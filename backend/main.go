package main

import (
  "context"
  "encoding/json"
  "errors"
  "fmt"
  "log"
  "net/http"
  "os"
  "strings"
  "sync"
  "time"

  "github.com/google/uuid"
  "github.com/jackc/pgx/v5/pgconn"
  "github.com/jackc/pgx/v5/pgxpool"
  "golang.org/x/crypto/bcrypt"
)

type app struct { db *pgxpool.Pool; subscribers map[chan []byte]struct{}; mu sync.Mutex }
type user struct { ID string `json:"id"`; Email string `json:"email"`; DisplayName string `json:"displayName"`; Role string `json:"role"` }
type contextKey string
const userKey contextKey = "user"

func main() {
  ctx := context.Background()
  dbURL := env("DATABASE_URL", "postgres://spaceverse:spaceverse_local_only@localhost:55432/spaceverse?sslmode=disable")
  config, err := pgxpool.ParseConfig(dbURL); if err != nil { log.Fatal(err) }
  config.MaxConns = 10
  var pool *pgxpool.Pool
  for attempt := 1; attempt <= 30; attempt++ { pool, err = pgxpool.NewWithConfig(ctx, config); if err == nil && pool.Ping(ctx) == nil { break }; if pool != nil { pool.Close() }; time.Sleep(time.Second) }
  if err != nil || pool == nil { log.Fatal("database unavailable") }
  defer pool.Close()
  a := &app{db: pool, subscribers: map[chan []byte]struct{}{}}
  mux := http.NewServeMux()
  mux.HandleFunc("/health", a.health)
  mux.Handle("/api/auth/login", http.HandlerFunc(a.login))
  mux.Handle("/api/auth/register", http.HandlerFunc(a.register))
  mux.Handle("/api/auth/logout", a.withUser(http.HandlerFunc(a.logout)))
  mux.Handle("/api/me", a.withUser(http.HandlerFunc(a.me)))
  mux.Handle("/api/spaces", a.withUser(http.HandlerFunc(a.spaces)))
  mux.Handle("/api/bookings", a.withUser(http.HandlerFunc(a.bookings)))
  mux.Handle("/api/bookings/", a.withUser(http.HandlerFunc(a.bookings)))
  mux.Handle("/api/events", a.withUser(http.HandlerFunc(a.events)))
  mux.Handle("/api/analytics/summary", a.withUser(http.HandlerFunc(a.analytics)))
  handler := a.cors(a.logging(mux))
  port := env("PORT", "8080")
  log.Printf("SpaceVerse API listening on :%s", port)
  log.Fatal(http.ListenAndServe(":"+port, handler))
}

func env(key, fallback string) string { if value := os.Getenv(key); value != "" { return value }; return fallback }
func overlaps(start, end, otherStart, otherEnd string) bool { return start < otherEnd && end > otherStart }
func isValidDate(value string) bool { _, err := time.Parse("2006-01-02", value); return err == nil }
func isValidTime(value string) bool { if len(value) != 5 || value[2] != ':' { return false }; _, err := time.Parse("15:04", value); return err == nil }
func (a *app) logging(next http.Handler) http.Handler { return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) { start := time.Now(); next.ServeHTTP(w, r); log.Printf("%s %s %s", r.Method, r.URL.Path, time.Since(start)) }) }
func (a *app) cors(next http.Handler) http.Handler { return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) { origin := env("CORS_ORIGIN", "http://localhost:3000"); w.Header().Set("Access-Control-Allow-Origin", origin); w.Header().Set("Access-Control-Allow-Credentials", "true"); w.Header().Set("Access-Control-Allow-Headers", "Content-Type"); w.Header().Set("Access-Control-Allow-Methods", "GET,POST,DELETE,OPTIONS"); if r.Method == http.MethodOptions { w.WriteHeader(http.StatusNoContent); return }; next.ServeHTTP(w, r) }) }
func writeJSON(w http.ResponseWriter, status int, value any) { w.Header().Set("Content-Type", "application/json"); w.WriteHeader(status); _ = json.NewEncoder(w).Encode(value) }
func errorJSON(w http.ResponseWriter, status int, message string) { writeJSON(w, status, map[string]string{"error": message}) }
func decode(r *http.Request, target any) error { decoder := json.NewDecoder(http.MaxBytesReader(nil, r.Body, 1<<20)); decoder.DisallowUnknownFields(); return decoder.Decode(target) }

func (a *app) health(w http.ResponseWriter, r *http.Request) { if err := a.db.Ping(r.Context()); err != nil { errorJSON(w, 503, "database unavailable"); return }; writeJSON(w, 200, map[string]any{"ok": true, "service": "spaceverse-api", "database": "postgres"}) }

func (a *app) withUser(next http.Handler) http.Handler { return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) { cookie, err := r.Cookie("spaceverse_session"); if err != nil { errorJSON(w, 401, "Authentication required"); return }; var found user; err = a.db.QueryRow(r.Context(), `SELECT u.id,u.email,u.display_name,u.role FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.id=$1 AND s.expires_at>now()`, cookie.Value).Scan(&found.ID,&found.Email,&found.DisplayName,&found.Role); if err != nil { errorJSON(w, 401, "Session expired"); return }; next.ServeHTTP(w, r.WithContext(context.WithValue(r.Context(), userKey, found))) }) }
func current(r *http.Request) user { return r.Context().Value(userKey).(user) }

type loginRequest struct { Email string `json:"email"`; Password string `json:"password"` }
func (a *app) login(w http.ResponseWriter, r *http.Request) { if r.Method != http.MethodPost { errorJSON(w,405,"Method not allowed"); return }; var body loginRequest; if err:=decode(r,&body); err!=nil { errorJSON(w,400,"Invalid request"); return }; var found user; var hash string; err:=a.db.QueryRow(r.Context(),`SELECT id,email,display_name,role,password_hash FROM users WHERE email=$1`,strings.ToLower(strings.TrimSpace(body.Email))).Scan(&found.ID,&found.Email,&found.DisplayName,&found.Role,&hash); if err!=nil || bcrypt.CompareHashAndPassword([]byte(hash),[]byte(body.Password))!=nil { errorJSON(w,401,"Email or password is incorrect"); return }; a.createSession(w,r,found) }
func (a *app) register(w http.ResponseWriter, r *http.Request) { if r.Method != http.MethodPost { errorJSON(w,405,"Method not allowed"); return }; var body struct{ Email string `json:"email"`; Password string `json:"password"`; DisplayName string `json:"displayName"` }; if err:=decode(r,&body); err!=nil || len(body.Password)<8 || !strings.Contains(body.Email,"@") || len(strings.TrimSpace(body.DisplayName))<2 { errorJSON(w,400,"Name, valid email, and an 8-character password are required"); return }; hash,err:=bcrypt.GenerateFromPassword([]byte(body.Password),bcrypt.DefaultCost); if err!=nil { errorJSON(w,500,"Could not create account"); return }; found:=user{ID:uuid.NewString(),Email:strings.ToLower(strings.TrimSpace(body.Email)),DisplayName:strings.TrimSpace(body.DisplayName),Role:"MEMBER"}; _,err=a.db.Exec(r.Context(),`INSERT INTO users(id,email,display_name,password_hash) VALUES($1,$2,$3,$4)`,found.ID,found.Email,found.DisplayName,string(hash)); if err!=nil { errorJSON(w,409,"An account with that email already exists"); return }; a.createSession(w,r,found) }
func (a *app) createSession(w http.ResponseWriter, r *http.Request, found user) { id:=uuid.NewString(); _,err:=a.db.Exec(r.Context(),`INSERT INTO sessions(id,user_id,expires_at) VALUES($1,$2,now()+interval '7 days')`,id,found.ID); if err!=nil { errorJSON(w,500,"Could not create session"); return }; http.SetCookie(w,&http.Cookie{Name:"spaceverse_session",Value:id,Path:"/",HttpOnly:true,SameSite:http.SameSiteLaxMode,MaxAge:604800}); writeJSON(w,200,map[string]any{"user":found}) }
func (a *app) logout(w http.ResponseWriter,r *http.Request) { if cookie,err:=r.Cookie("spaceverse_session");err==nil { _,_=a.db.Exec(r.Context(),`DELETE FROM sessions WHERE id=$1`,cookie.Value) }; http.SetCookie(w,&http.Cookie{Name:"spaceverse_session",Value:"",Path:"/",MaxAge:-1,HttpOnly:true}); writeJSON(w,200,map[string]bool{"ok":true}) }
func (a *app) me(w http.ResponseWriter,r *http.Request) { writeJSON(w,200,map[string]any{"user":current(r)}) }

func (a *app) spaces(w http.ResponseWriter,r *http.Request) { if r.Method!=http.MethodGet { errorJSON(w,405,"Method not allowed");return }; rows,err:=a.db.Query(r.Context(),`SELECT r.id,r.name,r.room_type,r.capacity,r.facilities,r.layout,b.name,f.name,COALESCE((SELECT json_agg(json_build_object('id',s.id,'label',s.label,'position',s.position) ORDER BY s.label) FROM seats s WHERE s.room_id=r.id AND s.is_active),'[]'::json) FROM rooms r JOIN floors f ON f.id=r.floor_id JOIN buildings b ON b.id=f.building_id WHERE r.is_active ORDER BY r.name`);if err!=nil{errorJSON(w,500,"Could not load spaces");return};defer rows.Close();out:=[]map[string]any{};for rows.Next(){var id,name,typ,building,floor string;var capacity int;var facilities []string;var layout,seatData []byte;if err:=rows.Scan(&id,&name,&typ,&capacity,&facilities,&layout,&building,&floor,&seatData);err!=nil{errorJSON(w,500,"Could not read spaces");return};out=append(out,map[string]any{"id":id,"name":name,"type":typ,"capacity":capacity,"facilities":facilities,"layout":json.RawMessage(layout),"building":building,"floor":floor,"seats":json.RawMessage(seatData)})};writeJSON(w,200,out) }

type bookingRequest struct { RoomID string `json:"roomId"`; SeatID *string `json:"seatId"`; Purpose string `json:"purpose"`; Attendees int `json:"attendees"`; StartAt time.Time `json:"startAt"`; EndAt time.Time `json:"endAt"` }
func (a *app) bookings(w http.ResponseWriter,r *http.Request) { if r.Method == http.MethodDelete && strings.HasPrefix(r.URL.Path, "/api/bookings/") { a.cancelBooking(w,r,strings.TrimPrefix(r.URL.Path,"/api/bookings/")); return }; switch r.Method { case http.MethodGet:a.listBookings(w,r);case http.MethodPost:a.createBooking(w,r);default: errorJSON(w,405,"Method not allowed") } }
func (a *app) listBookings(w http.ResponseWriter,r *http.Request) { rows,err:=a.db.Query(r.Context(),`SELECT b.id,b.room_id,b.seat_id,r.name,b.purpose,b.attendees,b.start_at,b.end_at,b.status FROM bookings b JOIN rooms r ON r.id=b.room_id WHERE b.user_id=$1 AND b.status<>'CANCELLED' ORDER BY b.start_at`,current(r).ID);if err!=nil{errorJSON(w,500,"Could not load bookings");return};defer rows.Close();out:=[]map[string]any{};for rows.Next(){var id,roomID,roomName,purpose,status string;var seatID *string;var attendees int;var startAt,endAt time.Time;if err:=rows.Scan(&id,&roomID,&seatID,&roomName,&purpose,&attendees,&startAt,&endAt,&status);err!=nil{errorJSON(w,500,"Could not read bookings");return};out=append(out,map[string]any{"id":id,"roomId":roomID,"seatId":seatID,"roomName":roomName,"purpose":purpose,"attendees":attendees,"startAt":startAt,"endAt":endAt,"status":status})};writeJSON(w,200,out) }
func (a *app) createBooking(w http.ResponseWriter,r *http.Request) { var body bookingRequest;if err:=decode(r,&body);err!=nil||body.RoomID==""||body.Purpose==""||body.Attendees<1||body.EndAt.Before(body.StartAt){errorJSON(w,400,"Room, purpose, attendee count, and a valid time range are required");return};var capacity int;err:=a.db.QueryRow(r.Context(),`SELECT capacity FROM rooms WHERE id=$1 AND is_active`,body.RoomID).Scan(&capacity);if err!=nil{errorJSON(w,404,"Room not found");return};if body.Attendees>capacity{errorJSON(w,400,fmt.Sprintf("This room supports up to %d people",capacity));return};id:=uuid.NewString();_,err=a.db.Exec(r.Context(),`INSERT INTO bookings(id,user_id,room_id,seat_id,purpose,attendees,start_at,end_at) VALUES($1,$2,$3,$4,$5,$6,$7,$8)`,id,current(r).ID,body.RoomID,body.SeatID,strings.TrimSpace(body.Purpose),body.Attendees,body.StartAt,body.EndAt);if err!=nil{var pgErr *pgconn.PgError;if errors.As(err,&pgErr)&&pgErr.Code=="23P01"{errorJSON(w,409,"That room or seat is already booked for this time");return};errorJSON(w,500,"Could not create booking");return};_,_=a.db.Exec(r.Context(),`INSERT INTO notifications(id,user_id,title,body) VALUES($1,$2,$3,$4)`,uuid.NewString(),current(r).ID,"Booking confirmed","Your SpaceVerse reservation is confirmed.");event,_:=json.Marshal(map[string]any{"type":"booking.created","roomId":body.RoomID,"bookingId":id});a.broadcast(event);writeJSON(w,201,map[string]any{"id":id,"status":"CONFIRMED"}) }
func (a *app) cancelBooking(w http.ResponseWriter,r *http.Request,id string) { result,err:=a.db.Exec(r.Context(),`UPDATE bookings SET status='CANCELLED' WHERE id=$1 AND user_id=$2 AND status IN ('CONFIRMED','CHECKED_IN')`,id,current(r).ID);if err!=nil{errorJSON(w,500,"Could not cancel booking");return};if result.RowsAffected()==0{errorJSON(w,404,"Booking not found");return};event,_:=json.Marshal(map[string]any{"type":"booking.cancelled","bookingId":id});a.broadcast(event);writeJSON(w,200,map[string]bool{"ok":true}) }

func (a *app) events(w http.ResponseWriter,r *http.Request) { if r.Method!=http.MethodGet{errorJSON(w,405,"Method not allowed");return};w.Header().Set("Content-Type","text/event-stream");w.Header().Set("Cache-Control","no-cache");w.Header().Set("Connection","keep-alive");flusher,ok:=w.(http.Flusher);if !ok{return};ch:=make(chan []byte,4);a.mu.Lock();a.subscribers[ch]=struct{}{};a.mu.Unlock();defer func(){a.mu.Lock();delete(a.subscribers,ch);a.mu.Unlock()}();fmt.Fprint(w,"event: ready\ndata: {}\n\n");flusher.Flush();ticker:=time.NewTicker(25*time.Second);defer ticker.Stop();for{select{case<-r.Context().Done():return;case payload:=<-ch:fmt.Fprintf(w,"event: availability\ndata: %s\n\n",payload);flusher.Flush();case<-ticker.C:fmt.Fprint(w,": ping\n\n");flusher.Flush()}} }
func (a *app) broadcast(payload []byte){a.mu.Lock();defer a.mu.Unlock();for ch:=range a.subscribers{select{case ch<-payload:default:}}}
func (a *app) analytics(w http.ResponseWriter,r *http.Request){var total int;var hours float64;_ = a.db.QueryRow(r.Context(),`SELECT count(*) FROM bookings WHERE status<>'CANCELLED'`).Scan(&total);_ = a.db.QueryRow(r.Context(),`SELECT COALESCE(EXTRACT(EPOCH FROM SUM(end_at-start_at))/3600,0) FROM bookings WHERE status<>'CANCELLED'`).Scan(&hours);writeJSON(w,200,map[string]any{"totalReservations":total,"reservedHours":hours})}
