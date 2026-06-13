from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from contextlib import contextmanager
from datetime import datetime, timedelta, timezone
from email.message import EmailMessage
import base64
import binascii
import hmac
import hashlib
import json
import mimetypes
import os
import re
import secrets
import sqlite3
import smtplib
import ssl
from urllib.error import URLError
from urllib.parse import parse_qs, urlencode, urlparse
from urllib.request import Request, urlopen


ROOT_DIR = Path(__file__).resolve().parent
DATA_DIR = ROOT_DIR / "data"
SQL_PATH = ROOT_DIR / "database" / "tour_planner_india.sql"
DB_PATH = DATA_DIR / "tour_planner_india.db"
HOST = os.environ.get("HOST", "127.0.0.1")
PORT = int(os.environ.get("PORT", "8000"))
ALLOWED_ORIGIN = os.environ.get("ALLOWED_ORIGIN", "*")


TABLES = {
    "users": [
        "id",
        "name",
        "email",
        "password_hash",
        "password_salt",
        "role",
        "phone",
    ],
    "sessions": [
        "token",
        "userId",
        "role",
        "createdAt",
        "expiresAt",
    ],
    "destinations": [
        "id",
        "name",
        "country",
        "description",
        "status",
        "image",
    ],
    "packages": [
        "id",
        "title",
        "destination",
        "type",
        "duration",
        "guests",
        "rating",
        "price",
        "status",
        "image",
        "description",
        "itinerary",
    ],
    "bookings": [
        "id",
        "name",
        "email",
        "phone",
        "packageId",
        "travelers",
        "date",
        "notes",
        "status",
        "paymentStatus",
        "subtotal",
        "gstRate",
        "gstAmount",
        "total",
        "createdAt",
    ],
    "payments": [
        "id",
        "bookingId",
        "provider",
        "method",
        "transactionId",
        "amount",
        "status",
        "createdAt",
    ],
    "invoices": [
        "id",
        "bookingId",
        "invoiceNumber",
        "subtotal",
        "gstRate",
        "gstAmount",
        "grandTotal",
        "issuedAt",
    ],
    "enquiries": [
        "id",
        "name",
        "email",
        "destination",
        "budget",
        "message",
        "status",
        "createdAt",
    ],
    "blogs": [
        "id",
        "title",
        "category",
        "excerpt",
        "createdAt",
    ],
    "reviews": [
        "id",
        "name",
        "packageId",
        "rating",
        "message",
        "status",
        "createdAt",
    ],
    "upload_files": [
        "id",
        "entityType",
        "entityId",
        "originalName",
        "storedPath",
        "mimeType",
        "size",
        "uploadedAt",
    ],
    "notifications": [
        "id",
        "channel",
        "recipient",
        "subject",
        "message",
        "status",
        "createdAt",
    ],
}

STATE_TABLES = [
    "users",
    "destinations",
    "packages",
    "bookings",
    "enquiries",
    "blogs",
    "reviews",
    "payments",
    "invoices",
    "upload_files",
    "notifications",
]

CHILD_TABLES_FIRST = [
    "sessions",
    "notifications",
    "upload_files",
    "invoices",
    "payments",
    "reviews",
    "enquiries",
    "bookings",
    "blogs",
    "packages",
    "destinations",
    "users",
]

PUBLIC_USER_COLUMNS = ["id", "name", "email", "role", "phone"]
UPLOAD_DIR = ROOT_DIR / "uploads"
SESSION_HOURS = 8
GST_RATE = 5
MAX_UPLOAD_BYTES = 3 * 1024 * 1024
ALLOWED_UPLOAD_MIME_TYPES = {"image/jpeg", "image/png", "image/webp", "image/gif"}
EMAIL_PATTERN = re.compile(r"^[^\s@]+@[^\s@]+\.[^\s@]+$")
PHONE_PATTERN = re.compile(r"^\+?[\d\s-]{8,18}$")
RAZORPAY_KEY_ID = os.environ.get("RAZORPAY_KEY_ID", "").strip()
RAZORPAY_KEY_SECRET = os.environ.get("RAZORPAY_KEY_SECRET", "").strip()
RAZORPAY_WEBHOOK_SECRET = os.environ.get("RAZORPAY_WEBHOOK_SECRET", "").strip()
SMTP_HOST = os.environ.get("SMTP_HOST", "").strip()
SMTP_PORT = int(os.environ.get("SMTP_PORT", "587"))
SMTP_USER = os.environ.get("SMTP_USER", "").strip()
SMTP_PASSWORD = os.environ.get("SMTP_PASSWORD", "").strip()
SMTP_FROM = os.environ.get("SMTP_FROM", SMTP_USER or "noreply@tourplannerindia.local").strip()
SMTP_TLS = os.environ.get("SMTP_TLS", "true").lower() != "false"
TWILIO_ACCOUNT_SID = os.environ.get("TWILIO_ACCOUNT_SID", "").strip()
TWILIO_AUTH_TOKEN = os.environ.get("TWILIO_AUTH_TOKEN", "").strip()
TWILIO_FROM = os.environ.get("TWILIO_FROM", "").strip()
RATE_LIMIT_WINDOW_SECONDS = int(os.environ.get("RATE_LIMIT_WINDOW_SECONDS", "60"))
RATE_LIMIT_MAX_REQUESTS = int(os.environ.get("RATE_LIMIT_MAX_REQUESTS", "180"))
RATE_LIMIT_BUCKETS = {}


@contextmanager
def get_connection():
    DATA_DIR.mkdir(exist_ok=True)
    connection = sqlite3.connect(DB_PATH)
    connection.row_factory = sqlite3.Row
    connection.execute("PRAGMA foreign_keys = ON")
    try:
        yield connection
    finally:
        connection.close()


def database_schema_is_current():
    if not DB_PATH.exists():
        return True

    try:
        connection = sqlite3.connect(DB_PATH)
        try:
            tables = {
                row[0]
                for row in connection.execute(
                    "SELECT name FROM sqlite_master WHERE type = 'table'"
                ).fetchall()
            }
            required_tables = set(TABLES)
            if not required_tables.issubset(tables):
                return False

            for table, columns in TABLES.items():
                existing_columns = {
                    row[1] for row in connection.execute(f"PRAGMA table_info({table})")
                }
                if not set(columns).issubset(existing_columns):
                    return False
        finally:
            connection.close()
    except sqlite3.DatabaseError:
        return False

    return True


def initialize_database():
    if not SQL_PATH.exists():
        raise FileNotFoundError(f"SQL schema file not found: {SQL_PATH}")

    DATA_DIR.mkdir(exist_ok=True)
    if not database_schema_is_current():
        DB_PATH.unlink(missing_ok=True)

    with get_connection() as connection:
        connection.executescript(SQL_PATH.read_text(encoding="utf-8"))
        connection.commit()


def database_has_rows(connection):
    for table in TABLES:
        count = connection.execute(f"SELECT COUNT(*) FROM {table}").fetchone()[0]
        if count:
            return True
    return False


def row_to_dict(table, row):
    item = dict(row)
    if table == "users":
        item = {column: item.get(column) for column in PUBLIC_USER_COLUMNS}
    if table == "packages":
        try:
            item["itinerary"] = json.loads(item.get("itinerary") or "[]")
        except json.JSONDecodeError:
            item["itinerary"] = []
    return item


def read_state():
    initialize_database()
    with get_connection() as connection:
        if not database_has_rows(connection):
            return None

        state = {}
        for table in STATE_TABLES:
            rows = connection.execute(f"SELECT * FROM {table}").fetchall()
            state[table] = [row_to_dict(table, row) for row in rows]
        return state


def write_state(state):
    initialize_database()
    with get_connection() as connection:
        for table in CHILD_TABLES_FIRST:
            connection.execute(f"DELETE FROM {table}")

        for table, columns in TABLES.items():
            if table == "sessions":
                continue
            rows = state.get(table, [])
            if not isinstance(rows, list):
                rows = []

            placeholders = ", ".join(["?"] * len(columns))
            quoted_columns = ", ".join(columns)
            statement = f"INSERT OR REPLACE INTO {table} ({quoted_columns}) VALUES ({placeholders})"

            values = []
            for row in rows:
                prepared_row = []
                for column in columns:
                    value = row.get(column)
                    if table == "packages" and column == "itinerary":
                        value = json.dumps(value if isinstance(value, list) else [])
                    prepared_row.append(value)
                values.append(prepared_row)

            if values:
                connection.executemany(statement, values)

        connection.commit()


def reset_database():
    initialize_database()
    with get_connection() as connection:
        for table in CHILD_TABLES_FIRST:
            connection.execute(f"DELETE FROM {table}")
        connection.executescript(SQL_PATH.read_text(encoding="utf-8"))
        connection.commit()


def now_iso():
    return datetime.now(timezone.utc).replace(microsecond=0).isoformat()


def hash_password(password, salt):
    return hashlib.pbkdf2_hmac(
        "sha256",
        password.encode("utf-8"),
        salt.encode("utf-8"),
        120000,
    ).hex()


def create_password_record(password):
    salt = secrets.token_hex(16)
    return hash_password(password, salt), salt


def verify_password(password, password_hash, salt):
    return secrets.compare_digest(hash_password(password, salt), password_hash)


def make_id(connection, table, prefix):
    rows = connection.execute(f"SELECT id FROM {table}").fetchall()
    next_number = 1001
    for row in rows:
        try:
            next_number = max(next_number, int(str(row["id"]).split("-")[1]) + 1)
        except (IndexError, ValueError):
            continue
    return f"{prefix}-{next_number}"


def make_invoice_number(connection):
    rows = connection.execute("SELECT invoiceNumber FROM invoices").fetchall()
    next_number = 1001
    for row in rows:
        try:
            next_number = max(next_number, int(str(row["invoiceNumber"]).split("-")[-1]) + 1)
        except ValueError:
            continue
    return f"TPI-{datetime.now().year}-{next_number}"


def require_fields(payload, fields):
    missing = [field for field in fields if not str(payload.get(field, "")).strip()]
    if missing:
        raise ValueError(f"Missing required field(s): {', '.join(missing)}")


def validate_email(email):
    normalized = str(email or "").strip().lower()
    if not EMAIL_PATTERN.match(normalized):
        raise ValueError("Enter a valid email address.")
    return normalized


def validate_phone(phone):
    normalized = str(phone or "").strip()
    if not PHONE_PATTERN.match(normalized):
        raise ValueError("Enter a valid Indian phone number.")
    return normalized


def parse_positive_int(value, label, minimum=1, maximum=None):
    try:
        number = int(value)
    except (TypeError, ValueError) as error:
        raise ValueError(f"{label} must be a number.") from error
    if number < minimum:
        raise ValueError(f"{label} must be at least {minimum}.")
    if maximum is not None and number > maximum:
        raise ValueError(f"{label} must be at most {maximum}.")
    return number


def parse_rating(value):
    try:
        rating = float(value)
    except (TypeError, ValueError) as error:
        raise ValueError("Rating must be a number.") from error
    if rating < 1 or rating > 5:
        raise ValueError("Rating must be between 1 and 5.")
    return rating


def validate_travel_date(date_text):
    try:
        travel_date = datetime.strptime(str(date_text), "%Y-%m-%d").date()
    except ValueError as error:
        raise ValueError("Travel date must use YYYY-MM-DD format.") from error
    if travel_date < datetime.now().date():
        raise ValueError("Travel date cannot be in the past.")
    return str(date_text)


def get_request_user(headers):
    authorization = headers.get("Authorization", "")
    if not authorization.startswith("Bearer "):
        return None

    token = authorization.replace("Bearer ", "", 1).strip()
    initialize_database()
    with get_connection() as connection:
        row = connection.execute(
            """
            SELECT users.id, users.name, users.email, users.role, users.phone, sessions.expiresAt
            FROM sessions
            JOIN users ON users.id = sessions.userId
            WHERE sessions.token = ?
            """,
            (token,),
        ).fetchone()

        if not row:
            return None

        expires_at = datetime.fromisoformat(row["expiresAt"])
        if expires_at < datetime.now(timezone.utc):
            connection.execute("DELETE FROM sessions WHERE token = ?", (token,))
            connection.commit()
            return None

        return dict(row)


def assert_role(headers, roles):
    user = get_request_user(headers)
    if not user or user["role"] not in roles:
        raise PermissionError("You do not have permission to perform this action.")
    return user


def normalize_package_payload(payload, connection, existing=None):
    require_fields(payload, ["title", "destination", "type", "duration", "description"])
    price = parse_positive_int(payload.get("price", existing["price"] if existing else 0), "Price")
    guests = parse_positive_int(
        payload.get("guests", existing["guests"] if existing else 1),
        "Guest capacity",
        maximum=500,
    )
    rating = parse_rating(payload.get("rating", existing["rating"] if existing else 4.8))
    itinerary = payload.get("itinerary")
    if not isinstance(itinerary, list):
        itinerary = existing["itinerary"] if existing and isinstance(existing.get("itinerary"), list) else [
            "Arrival support and welcome briefing",
            "Guided destination experience",
            "Leisure time with optional activities",
            "Departure assistance and customer follow-up",
        ]

    return {
        "id": payload.get("id") or make_id(connection, "packages", "PKG"),
        "title": payload["title"].strip(),
        "destination": payload["destination"].strip(),
        "type": payload["type"].strip(),
        "duration": payload["duration"].strip(),
        "guests": guests,
        "rating": rating,
        "price": price,
        "status": payload.get("status") or "Active",
        "image": payload.get("image") or "",
        "description": payload["description"].strip(),
        "itinerary": itinerary,
    }


def normalize_destination_payload(payload, connection):
    require_fields(payload, ["name", "country", "description"])
    return {
        "id": payload.get("id") or make_id(connection, "destinations", "DST"),
        "name": payload["name"].strip(),
        "country": payload["country"].strip(),
        "description": payload["description"].strip(),
        "status": payload.get("status") or "Active",
        "image": payload.get("image") or "",
    }


def create_invoice_and_payment(connection, booking, payment_status="Pending"):
    payment_id = make_id(connection, "payments", "PAY")
    invoice_id = make_id(connection, "invoices", "INV")
    invoice_number = make_invoice_number(connection)
    transaction_id = f"rzp_demo_{secrets.token_hex(6)}" if payment_status == "Paid" else None

    connection.execute(
        """
        INSERT OR REPLACE INTO payments
        (id, bookingId, provider, method, transactionId, amount, status, createdAt)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (
            payment_id,
            booking["id"],
            "Razorpay Demo",
            "UPI",
            transaction_id,
            booking["total"],
            payment_status,
            now_iso(),
        ),
    )
    connection.execute(
        """
        INSERT OR REPLACE INTO invoices
        (id, bookingId, invoiceNumber, subtotal, gstRate, gstAmount, grandTotal, issuedAt)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (
            invoice_id,
            booking["id"],
            invoice_number,
            booking["subtotal"],
            booking["gstRate"],
            booking["gstAmount"],
            booking["total"],
            now_iso(),
        ),
    )
    return invoice_number


def razorpay_is_configured():
    return bool(RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET)


def get_payment_config():
    return {
        "razorpay": {
            "enabled": razorpay_is_configured(),
            "keyId": RAZORPAY_KEY_ID if razorpay_is_configured() else "",
            "mode": "live" if razorpay_is_configured() else "demo",
        },
        "email": {"enabled": bool(SMTP_HOST and SMTP_FROM)},
        "sms": {"enabled": bool(TWILIO_ACCOUNT_SID and TWILIO_AUTH_TOKEN and TWILIO_FROM)},
    }


def create_razorpay_order(booking):
    if not razorpay_is_configured():
        raise ValueError("Razorpay credentials are not configured.")

    credentials = f"{RAZORPAY_KEY_ID}:{RAZORPAY_KEY_SECRET}".encode("utf-8")
    payload = json.dumps(
        {
            "amount": int(booking["total"]) * 100,
            "currency": "INR",
            "receipt": booking["id"],
            "notes": {
                "bookingId": booking["id"],
                "customer": booking["name"],
                "source": "Tour Planner India",
            },
        }
    ).encode("utf-8")
    request = Request(
        "https://api.razorpay.com/v1/orders",
        data=payload,
        headers={
            "Authorization": f"Basic {base64.b64encode(credentials).decode('ascii')}",
            "Content-Type": "application/json",
        },
        method="POST",
    )
    try:
        with urlopen(request, timeout=15) as response:
            return json.loads(response.read().decode("utf-8"))
    except URLError as error:
        raise ValueError(f"Unable to create Razorpay order: {error}") from error


def verify_razorpay_signature(order_id, payment_id, signature):
    if not razorpay_is_configured():
        raise ValueError("Razorpay credentials are not configured.")
    expected = hmac.new(
        RAZORPAY_KEY_SECRET.encode("utf-8"),
        f"{order_id}|{payment_id}".encode("utf-8"),
        hashlib.sha256,
    ).hexdigest()
    if not hmac.compare_digest(expected, signature):
        raise PermissionError("Razorpay signature verification failed.")


def send_email_notification(recipient, subject, message):
    if not SMTP_HOST:
        return "Queued"

    email = EmailMessage()
    email["From"] = SMTP_FROM
    email["To"] = recipient
    email["Subject"] = subject
    email.set_content(message)

    context = ssl.create_default_context()
    try:
        if SMTP_TLS:
            with smtplib.SMTP(SMTP_HOST, SMTP_PORT, timeout=15) as smtp:
                smtp.starttls(context=context)
                if SMTP_USER and SMTP_PASSWORD:
                    smtp.login(SMTP_USER, SMTP_PASSWORD)
                smtp.send_message(email)
        else:
            with smtplib.SMTP_SSL(SMTP_HOST, SMTP_PORT, context=context, timeout=15) as smtp:
                if SMTP_USER and SMTP_PASSWORD:
                    smtp.login(SMTP_USER, SMTP_PASSWORD)
                smtp.send_message(email)
    except (OSError, smtplib.SMTPException):
        return "Failed"
    return "Sent"


def send_sms_notification(recipient, message):
    if not (TWILIO_ACCOUNT_SID and TWILIO_AUTH_TOKEN and TWILIO_FROM):
        return "Queued"

    credentials = f"{TWILIO_ACCOUNT_SID}:{TWILIO_AUTH_TOKEN}".encode("utf-8")
    payload = urlencode({"From": TWILIO_FROM, "To": recipient, "Body": message}).encode("utf-8")
    request = Request(
        f"https://api.twilio.com/2010-04-01/Accounts/{TWILIO_ACCOUNT_SID}/Messages.json",
        data=payload,
        headers={
            "Authorization": f"Basic {base64.b64encode(credentials).decode('ascii')}",
            "Content-Type": "application/x-www-form-urlencoded",
        },
        method="POST",
    )
    try:
        with urlopen(request, timeout=15):
            return "Sent"
    except URLError:
        return "Failed"


def pdf_text(value):
    return str(value).replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)")


def build_invoice_pdf(booking, invoice, package_title):
    lines = [
        ("Tour Planner India", 20),
        ("GST Travel Invoice / Receipt", 14),
        (f"Invoice: {invoice['invoiceNumber']}", 11),
        (f"Booking: {booking['id']}", 11),
        (f"Issued At: {invoice['issuedAt']}", 11),
        ("", 11),
        (f"Customer: {booking['name']}", 11),
        (f"Email: {booking['email']}", 11),
        (f"Phone: {booking['phone']}", 11),
        (f"Package: {package_title}", 11),
        (f"Travel Date: {booking['date']}", 11),
        (f"Travelers: {booking['travelers']}", 11),
        ("", 11),
        (f"Subtotal: INR {invoice['subtotal']}", 12),
        (f"GST ({invoice['gstRate']}%): INR {invoice['gstAmount']}", 12),
        (f"Grand Total: INR {invoice['grandTotal']}", 14),
        ("", 11),
        ("This invoice is generated by Tour Planner India.", 10),
    ]
    y_position = 800
    commands = ["BT"]
    for index, (line, size) in enumerate(lines):
        if index:
            y_position -= 24 if size >= 14 else 18
        commands.append(f"/F1 {size} Tf")
        commands.append(f"1 0 0 1 50 {y_position} Tm")
        commands.append(f"({pdf_text(line)}) Tj")
    commands.append("ET")
    content = "\n".join(commands).encode("latin-1", errors="replace")
    objects = [
        b"<< /Type /Catalog /Pages 2 0 R >>",
        b"<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
        b"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
        b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
        b"<< /Length " + str(len(content)).encode("ascii") + b" >>\nstream\n" + content + b"\nendstream",
    ]
    pdf = bytearray(b"%PDF-1.4\n")
    offsets = [0]
    for number, item in enumerate(objects, start=1):
        offsets.append(len(pdf))
        pdf.extend(f"{number} 0 obj\n".encode("ascii"))
        pdf.extend(item)
        pdf.extend(b"\nendobj\n")
    xref_offset = len(pdf)
    pdf.extend(f"xref\n0 {len(objects) + 1}\n".encode("ascii"))
    pdf.extend(b"0000000000 65535 f \n")
    for offset in offsets[1:]:
        pdf.extend(f"{offset:010d} 00000 n \n".encode("ascii"))
    pdf.extend(
        f"trailer\n<< /Size {len(objects) + 1} /Root 1 0 R >>\nstartxref\n{xref_offset}\n%%EOF".encode(
            "ascii"
        )
    )
    return bytes(pdf)


def queue_notification(connection, channel, recipient, subject, message):
    delivery_status = (
        send_email_notification(recipient, subject, message)
        if channel == "Email"
        else send_sms_notification(recipient, message)
    )
    connection.execute(
        """
        INSERT INTO notifications
        (id, channel, recipient, subject, message, status, createdAt)
        VALUES (?, ?, ?, ?, ?, ?, ?)
        """,
        (
            make_id(connection, "notifications", "NOT"),
            channel,
            recipient,
            subject,
            message,
            delivery_status,
            now_iso(),
        ),
    )


def get_table_rows(connection, table, where="", params=(), order_by="id"):
    query = f"SELECT * FROM {table}"
    if where:
        query += f" WHERE {where}"
    query += f" ORDER BY {order_by}"
    return [row_to_dict(table, row) for row in connection.execute(query, params).fetchall()]


def paginate(rows, query):
    page = max(int(query.get("page", ["1"])[0] or "1"), 1)
    page_size = min(max(int(query.get("pageSize", ["6"])[0] or "6"), 1), 50)
    start = (page - 1) * page_size
    return {
        "items": rows[start : start + page_size],
        "page": page,
        "pageSize": page_size,
        "total": len(rows),
        "totalPages": max((len(rows) + page_size - 1) // page_size, 1),
    }


def rate_limit_exceeded(client_ip):
    now = datetime.now(timezone.utc).timestamp()
    bucket = [
        timestamp
        for timestamp in RATE_LIMIT_BUCKETS.get(client_ip, [])
        if now - timestamp < RATE_LIMIT_WINDOW_SECONDS
    ]
    if len(bucket) >= RATE_LIMIT_MAX_REQUESTS:
        RATE_LIMIT_BUCKETS[client_ip] = bucket
        return True
    bucket.append(now)
    RATE_LIMIT_BUCKETS[client_ip] = bucket
    return False


class TourPlannerHandler(SimpleHTTPRequestHandler):
    server_version = "TourPlannerIndiaSQLite/1.0"

    def end_headers(self):
        self.send_header("Access-Control-Allow-Origin", ALLOWED_ORIGIN)
        self.send_header("Access-Control-Allow-Methods", "GET, POST, PATCH, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, Authorization")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("X-Frame-Options", "SAMEORIGIN")
        self.send_header("Referrer-Policy", "strict-origin-when-cross-origin")
        self.send_header(
            "Content-Security-Policy",
            "default-src 'self'; "
            "script-src 'self' 'unsafe-inline' https://checkout.razorpay.com; "
            "style-src 'self' 'unsafe-inline'; "
            "img-src 'self' data: https://images.unsplash.com; "
            "connect-src 'self' https://api.razorpay.com; "
            "frame-src 'self' https://api.razorpay.com https://checkout.razorpay.com;",
        )
        super().end_headers()

    def reject_if_rate_limited(self):
        client_ip = self.client_address[0] if self.client_address else "unknown"
        if rate_limit_exceeded(client_ip):
            self.send_json({"error": "Too many requests. Please try again shortly."}, status=429)
            return True
        return False

    def do_OPTIONS(self):
        self.send_response(204)
        self.end_headers()

    def do_GET(self):
        if self.reject_if_rate_limited():
            return
        parsed_path = urlparse(self.path)
        route = parsed_path.path.strip("/").split("/")
        query = parse_qs(parsed_path.query)

        if parsed_path.path == "/api/health":
            self.send_json({"ok": True, "database": str(DB_PATH)})
            return

        if parsed_path.path == "/api/config":
            self.send_json(get_payment_config())
            return

        if parsed_path.path == "/api/state":
            self.send_json({"state": read_state()})
            return

        if parsed_path.path == "/api/packages":
            self.handle_get_packages(query)
            return

        if len(route) == 3 and route[:2] == ["api", "packages"]:
            self.handle_get_record("packages", route[2])
            return

        if parsed_path.path == "/api/profile":
            try:
                self.handle_get_profile()
            except PermissionError as error:
                self.send_json({"error": str(error)}, status=403)
            return

        if len(route) == 3 and route[:2] == ["api", "invoices"]:
            try:
                self.handle_get_invoice(route[2])
            except PermissionError as error:
                self.send_json({"error": str(error)}, status=403)
            return

        if len(route) == 4 and route[:2] == ["api", "invoices"] and route[3] == "pdf":
            try:
                self.handle_get_invoice_pdf(route[2])
            except PermissionError as error:
                self.send_json({"error": str(error)}, status=403)
            return

        if parsed_path.path == "/api/bookings":
            try:
                self.handle_get_bookings(query)
            except PermissionError as error:
                self.send_json({"error": str(error)}, status=403)
            return

        if parsed_path.path == "/":
            self.path = "/index.html"

        return super().do_GET()

    def do_POST(self):
        if self.reject_if_rate_limited():
            return
        parsed_path = urlparse(self.path)
        route = parsed_path.path.strip("/").split("/")

        if parsed_path.path == "/api/state":
            self.send_json(
                {"error": "Whole-state writes are disabled. Use CRUD API endpoints."},
                status=405,
            )
            return

        if parsed_path.path == "/api/reset":
            try:
                assert_role(self.headers, {"admin"})
                reset_database()
                self.send_json({"ok": True, "state": read_state()})
            except PermissionError as error:
                self.send_json({"error": str(error)}, status=403)
            return

        try:
            if parsed_path.path == "/api/auth/login":
                self.handle_login()
                return

            if parsed_path.path == "/api/auth/register":
                self.handle_register()
                return

            if parsed_path.path == "/api/auth/logout":
                self.handle_logout()
                return

            if parsed_path.path == "/api/packages":
                self.handle_create_package()
                return

            if parsed_path.path == "/api/destinations":
                self.handle_create_destination()
                return

            if parsed_path.path == "/api/bookings":
                self.handle_create_booking()
                return

            if parsed_path.path == "/api/enquiries":
                self.handle_create_enquiry()
                return

            if parsed_path.path == "/api/reviews":
                self.handle_create_review()
                return

            if parsed_path.path == "/api/blogs":
                self.handle_create_blog()
                return

            if parsed_path.path == "/api/payments/create":
                self.handle_create_payment()
                return

            if parsed_path.path == "/api/payments/verify":
                self.handle_verify_payment()
                return

            if parsed_path.path == "/api/payments/webhook":
                self.handle_payment_webhook()
                return

            if parsed_path.path == "/api/uploads":
                self.handle_upload()
                return
        except PermissionError as error:
            self.send_json({"error": str(error)}, status=403)
            return
        except ValueError as error:
            self.send_json({"error": str(error)}, status=400)
            return

        self.send_error(404, "API endpoint not found")

    def do_PATCH(self):
        if self.reject_if_rate_limited():
            return
        parsed_path = urlparse(self.path)
        route = parsed_path.path.strip("/").split("/")

        if len(route) != 3 or route[0] != "api":
            self.send_error(404, "API endpoint not found")
            return

        resource, record_id = route[1], route[2]
        allowed_resources = {"packages", "destinations", "bookings", "enquiries", "reviews"}
        if resource not in allowed_resources:
            self.send_error(404, "API endpoint not found")
            return

        try:
            assert_role(self.headers, {"admin"})
            payload = self.read_json_body()
            self.handle_patch_record(resource, record_id, payload)
        except PermissionError as error:
            self.send_json({"error": str(error)}, status=403)
        except ValueError as error:
            self.send_json({"error": str(error)}, status=400)

    def handle_get_packages(self, query):
        initialize_database()
        with get_connection() as connection:
            rows = get_table_rows(connection, "packages", order_by="title")

        search = query.get("search", [""])[0].lower().strip()
        destination = query.get("destination", [""])[0].strip()
        package_type = query.get("type", [""])[0].strip()
        sort = query.get("sort", ["title"])[0]
        order = query.get("order", ["asc"])[0]

        if search:
            rows = [
                row
                for row in rows
                if search in f"{row['title']} {row['destination']} {row['type']}".lower()
            ]
        if destination:
            rows = [row for row in rows if row["destination"] == destination]
        if package_type:
            rows = [row for row in rows if row["type"] == package_type]

        if sort in {"title", "destination", "price", "rating", "duration"}:
            rows.sort(key=lambda row: row.get(sort) or "", reverse=order == "desc")

        self.send_json(paginate(rows, query))

    def handle_get_bookings(self, query):
        user = assert_role(self.headers, {"admin", "customer"})
        initialize_database()
        with get_connection() as connection:
            rows = get_table_rows(connection, "bookings", order_by="createdAt DESC")
            package_lookup = {
                row["id"]: row["title"]
                for row in connection.execute("SELECT id, title FROM packages").fetchall()
            }

        search = query.get("search", [""])[0].lower().strip()
        status = query.get("status", [""])[0].strip()
        payment_status = query.get("paymentStatus", [""])[0].strip()
        sort = query.get("sort", ["createdAt"])[0]
        order = query.get("order", ["desc"])[0]

        if user["role"] == "customer":
            rows = [row for row in rows if row["email"].lower() == user["email"].lower()]

        if search:
            rows = [
                row
                for row in rows
                if search
                in f"{row['id']} {row['name']} {row['email']} {row['phone']} {package_lookup.get(row['packageId'], '')}".lower()
            ]
        if status:
            rows = [row for row in rows if row["status"] == status]
        if payment_status:
            rows = [row for row in rows if row["paymentStatus"] == payment_status]

        if sort in {"id", "name", "date", "createdAt", "status", "paymentStatus", "total"}:
            rows.sort(
                key=lambda row: float(row.get("total") or 0)
                if sort == "total"
                else str(row.get(sort) or ""),
                reverse=order == "desc",
            )
        self.send_json(paginate(rows, query))

    def handle_get_record(self, table, record_id):
        initialize_database()
        with get_connection() as connection:
            row = connection.execute(f"SELECT * FROM {table} WHERE id = ?", (record_id,)).fetchone()
        if not row:
            self.send_json({"error": "Record not found."}, status=404)
            return
        self.send_json(row_to_dict(table, row))

    def handle_get_profile(self):
        user = assert_role(self.headers, {"admin", "customer"})
        initialize_database()
        with get_connection() as connection:
            bookings = [
                row_to_dict("bookings", row)
                for row in connection.execute(
                    "SELECT * FROM bookings WHERE email = ? ORDER BY createdAt DESC",
                    (user["email"],),
                ).fetchall()
            ]
            invoices = get_table_rows(connection, "invoices")
            payments = get_table_rows(connection, "payments")
        self.send_json({"user": user, "bookings": bookings, "invoices": invoices, "payments": payments})

    def handle_get_invoice(self, booking_id):
        user = assert_role(self.headers, {"admin", "customer"})
        initialize_database()
        with get_connection() as connection:
            booking = connection.execute("SELECT * FROM bookings WHERE id = ?", (booking_id,)).fetchone()
            invoice = connection.execute(
                "SELECT * FROM invoices WHERE bookingId = ?",
                (booking_id,),
            ).fetchone()
            if not booking or not invoice:
                self.send_json({"error": "Invoice not found."}, status=404)
                return
            if user["role"] == "customer" and booking["email"].lower() != user["email"].lower():
                self.send_json({"error": "Invoice access denied."}, status=403)
                return
            self.send_json({"booking": row_to_dict("bookings", booking), "invoice": dict(invoice)})

    def handle_get_invoice_pdf(self, booking_id):
        user = assert_role(self.headers, {"admin", "customer"})
        initialize_database()
        with get_connection() as connection:
            booking = connection.execute("SELECT * FROM bookings WHERE id = ?", (booking_id,)).fetchone()
            invoice = connection.execute(
                "SELECT * FROM invoices WHERE bookingId = ?",
                (booking_id,),
            ).fetchone()
            package = None
            if booking:
                package = connection.execute(
                    "SELECT title FROM packages WHERE id = ?",
                    (booking["packageId"],),
                ).fetchone()
            if not booking or not invoice:
                self.send_json({"error": "Invoice not found."}, status=404)
                return
            if user["role"] == "customer" and booking["email"].lower() != user["email"].lower():
                self.send_json({"error": "Invoice access denied."}, status=403)
                return

            pdf = build_invoice_pdf(
                row_to_dict("bookings", booking),
                dict(invoice),
                package["title"] if package else "Travel Package",
            )
            self.send_binary(
                pdf,
                "application/pdf",
                f"{invoice['invoiceNumber']}.pdf",
            )

    def handle_login(self):
        payload = self.read_json_body()
        require_fields(payload, ["email", "password", "role"])
        email = validate_email(payload["email"])
        initialize_database()
        with get_connection() as connection:
            user = connection.execute(
                "SELECT * FROM users WHERE lower(email) = lower(?) AND role = ?",
                (email, payload["role"]),
            ).fetchone()
            if not user or not verify_password(
                payload["password"], user["password_hash"], user["password_salt"]
            ):
                raise ValueError("Invalid email, password, or role.")

            token = secrets.token_urlsafe(32)
            created_at = datetime.now(timezone.utc)
            expires_at = created_at + timedelta(hours=SESSION_HOURS)
            connection.execute(
                """
                INSERT INTO sessions (token, userId, role, createdAt, expiresAt)
                VALUES (?, ?, ?, ?, ?)
                """,
                (token, user["id"], user["role"], created_at.isoformat(), expires_at.isoformat()),
            )
            connection.commit()
            public_user = {column: user[column] for column in PUBLIC_USER_COLUMNS}
            public_user["token"] = token
            self.send_json({"user": public_user})

    def handle_register(self):
        payload = self.read_json_body()
        require_fields(payload, ["name", "email", "password"])
        email = validate_email(payload["email"])
        if len(str(payload["password"])) < 6:
            raise ValueError("Password must be at least 6 characters.")
        password_hash, password_salt = create_password_record(payload["password"])
        initialize_database()
        with get_connection() as connection:
            if connection.execute(
                "SELECT 1 FROM users WHERE lower(email) = lower(?)",
                (email,),
            ).fetchone():
                raise ValueError("An account with this email already exists.")

            user_id = make_id(connection, "users", "USR")
            connection.execute(
                """
                INSERT INTO users (id, name, email, password_hash, password_salt, role, phone)
                VALUES (?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    user_id,
                    payload["name"].strip(),
                    email,
                    password_hash,
                    password_salt,
                    "customer",
                    payload.get("phone", "-"),
                ),
            )
            connection.commit()

        self.send_json({"ok": True})

    def handle_logout(self):
        authorization = self.headers.get("Authorization", "")
        token = authorization.replace("Bearer ", "", 1).strip() if authorization else ""
        if token:
            initialize_database()
            with get_connection() as connection:
                connection.execute("DELETE FROM sessions WHERE token = ?", (token,))
                connection.commit()
        self.send_json({"ok": True})

    def handle_create_package(self):
        assert_role(self.headers, {"admin"})
        payload = self.read_json_body()
        initialize_database()
        with get_connection() as connection:
            package = normalize_package_payload(payload, connection)
            connection.execute(
                """
                INSERT INTO packages
                (id, title, destination, type, duration, guests, rating, price, status, image, description, itinerary)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    package["id"],
                    package["title"],
                    package["destination"],
                    package["type"],
                    package["duration"],
                    package["guests"],
                    package["rating"],
                    package["price"],
                    package["status"],
                    package["image"],
                    package["description"],
                    json.dumps(package["itinerary"]),
                ),
            )
            connection.commit()
        self.send_json({"package": package}, status=201)

    def handle_create_destination(self):
        assert_role(self.headers, {"admin"})
        payload = self.read_json_body()
        initialize_database()
        with get_connection() as connection:
            destination = normalize_destination_payload(payload, connection)
            connection.execute(
                """
                INSERT INTO destinations (id, name, country, description, status, image)
                VALUES (?, ?, ?, ?, ?, ?)
                """,
                (
                    destination["id"],
                    destination["name"],
                    destination["country"],
                    destination["description"],
                    destination["status"],
                    destination["image"],
                ),
            )
            connection.commit()
        self.send_json({"destination": destination}, status=201)

    def handle_create_booking(self):
        payload = self.read_json_body()
        require_fields(payload, ["name", "email", "phone", "packageId", "travelers", "date"])
        email = validate_email(payload["email"])
        phone = validate_phone(payload["phone"])
        travelers = parse_positive_int(payload["travelers"], "Travelers", maximum=50)
        travel_date = validate_travel_date(payload["date"])
        initialize_database()
        with get_connection() as connection:
            package = connection.execute(
                "SELECT * FROM packages WHERE id = ?",
                (payload["packageId"],),
            ).fetchone()
            if not package:
                raise ValueError("Selected package does not exist.")

            subtotal = travelers * int(package["price"])
            gst_amount = round(subtotal * GST_RATE / 100)
            total = subtotal + gst_amount
            booking = {
                "id": make_id(connection, "bookings", "BK"),
                "name": payload["name"].strip(),
                "email": email,
                "phone": phone,
                "packageId": payload["packageId"],
                "travelers": travelers,
                "date": travel_date,
                "notes": payload.get("notes", "").strip(),
                "status": "Pending",
                "paymentStatus": "Unpaid",
                "subtotal": subtotal,
                "gstRate": GST_RATE,
                "gstAmount": gst_amount,
                "total": total,
                "createdAt": now_iso(),
            }
            connection.execute(
                """
                INSERT INTO bookings
                (id, name, email, phone, packageId, travelers, date, notes, status, paymentStatus, subtotal, gstRate, gstAmount, total, createdAt)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                tuple(booking[column] for column in TABLES["bookings"]),
            )
            invoice_number = create_invoice_and_payment(connection, booking)
            queue_notification(
                connection,
                "Email",
                booking["email"],
                f"Booking received - {booking['id']}",
                f"Your booking has been created. Invoice {invoice_number} is ready.",
            )
            queue_notification(
                connection,
                "SMS",
                booking["phone"],
                "Tour Planner India booking received",
                f"Booking {booking['id']} is created. Payment is pending.",
            )
            connection.commit()
        self.send_json({"booking": booking, "state": read_state()}, status=201)

    def handle_create_enquiry(self):
        payload = self.read_json_body()
        require_fields(payload, ["name", "email", "destination", "message"])
        email = validate_email(payload["email"])
        initialize_database()
        with get_connection() as connection:
            enquiry = {
                "id": make_id(connection, "enquiries", "ENQ"),
                "name": payload["name"].strip(),
                "email": email,
                "destination": payload["destination"].strip(),
                "budget": payload.get("budget", "").strip(),
                "message": payload["message"].strip(),
                "status": "New",
                "createdAt": now_iso(),
            }
            connection.execute(
                """
                INSERT INTO enquiries (id, name, email, destination, budget, message, status, createdAt)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                """,
                tuple(enquiry[column] for column in TABLES["enquiries"]),
            )
            queue_notification(
                connection,
                "Email",
                enquiry["email"],
                f"Enquiry received - {enquiry['id']}",
                "Our India travel expert will contact you shortly.",
            )
            connection.commit()
        self.send_json({"enquiry": enquiry, "state": read_state()}, status=201)

    def handle_create_review(self):
        payload = self.read_json_body()
        require_fields(payload, ["name", "packageId", "message", "rating"])
        rating = parse_positive_int(payload["rating"], "Rating", minimum=1, maximum=5)
        initialize_database()
        with get_connection() as connection:
            if not connection.execute(
                "SELECT 1 FROM packages WHERE id = ?",
                (payload["packageId"],),
            ).fetchone():
                raise ValueError("Selected package does not exist.")

            review = {
                "id": make_id(connection, "reviews", "REV"),
                "name": payload["name"].strip(),
                "packageId": payload["packageId"],
                "rating": rating,
                "message": payload["message"].strip(),
                "status": "Pending",
                "createdAt": now_iso(),
            }
            connection.execute(
                """
                INSERT INTO reviews (id, name, packageId, rating, message, status, createdAt)
                VALUES (?, ?, ?, ?, ?, ?, ?)
                """,
                tuple(review[column] for column in TABLES["reviews"]),
            )
            connection.commit()
        self.send_json({"review": review, "state": read_state()}, status=201)

    def handle_create_blog(self):
        assert_role(self.headers, {"admin"})
        payload = self.read_json_body()
        require_fields(payload, ["title", "category", "excerpt"])
        initialize_database()
        with get_connection() as connection:
            blog = {
                "id": make_id(connection, "blogs", "BLOG"),
                "title": payload["title"].strip(),
                "category": payload["category"].strip(),
                "excerpt": payload["excerpt"].strip(),
                "createdAt": now_iso(),
            }
            connection.execute(
                """
                INSERT INTO blogs (id, title, category, excerpt, createdAt)
                VALUES (?, ?, ?, ?, ?)
                """,
                tuple(blog[column] for column in TABLES["blogs"]),
            )
            connection.commit()
        self.send_json({"blog": blog, "state": read_state()}, status=201)

    def handle_create_payment(self):
        user = assert_role(self.headers, {"admin", "customer"})
        payload = self.read_json_body()
        require_fields(payload, ["bookingId"])
        initialize_database()
        with get_connection() as connection:
            booking = connection.execute(
                "SELECT * FROM bookings WHERE id = ?",
                (payload["bookingId"],),
            ).fetchone()
            if not booking:
                raise ValueError("Booking not found.")
            if user["role"] == "customer" and booking["email"].lower() != user["email"].lower():
                raise PermissionError("Payment access denied.")

            if razorpay_is_configured() and not payload.get("demo"):
                order = create_razorpay_order(booking)
                payment = {
                    "id": make_id(connection, "payments", "PAY"),
                    "bookingId": booking["id"],
                    "provider": "Razorpay",
                    "method": payload.get("method", "UPI/Card/NetBanking"),
                    "transactionId": order["id"],
                    "amount": booking["total"],
                    "status": "Pending",
                    "createdAt": now_iso(),
                }
                connection.execute(
                    """
                    INSERT INTO payments (id, bookingId, provider, method, transactionId, amount, status, createdAt)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    tuple(payment[column] for column in TABLES["payments"]),
                )
                connection.commit()
                self.send_json(
                    {
                        "ok": True,
                        "checkout": {
                            "keyId": RAZORPAY_KEY_ID,
                            "orderId": order["id"],
                            "amount": order["amount"],
                            "currency": order["currency"],
                            "name": "Tour Planner India",
                            "description": f"Booking {booking['id']}",
                            "prefill": {
                                "name": booking["name"],
                                "email": booking["email"],
                                "contact": booking["phone"],
                            },
                        },
                        "payment": payment,
                        "state": read_state(),
                    }
                )
                return

            transaction_id = f"rzp_demo_{secrets.token_hex(8)}"
            payment = {
                "id": make_id(connection, "payments", "PAY"),
                "bookingId": booking["id"],
                "provider": "Razorpay Demo",
                "method": payload.get("method", "UPI"),
                "transactionId": transaction_id,
                "amount": booking["total"],
                "status": "Paid",
                "createdAt": now_iso(),
            }
            connection.execute(
                "UPDATE bookings SET paymentStatus = ?, status = ? WHERE id = ?",
                ("Paid", "Confirmed", booking["id"]),
            )
            connection.execute(
                """
                INSERT INTO payments (id, bookingId, provider, method, transactionId, amount, status, createdAt)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                """,
                tuple(payment[column] for column in TABLES["payments"]),
            )
            queue_notification(
                connection,
                "Email",
                booking["email"],
                f"Payment confirmed - {booking['id']}",
                f"Payment of INR {booking['total']} was received through Razorpay/UPI demo.",
            )
            connection.commit()
        self.send_json({"ok": True, "transactionId": transaction_id, "payment": payment, "state": read_state()})

    def handle_verify_payment(self):
        user = assert_role(self.headers, {"admin", "customer"})
        payload = self.read_json_body()
        require_fields(
            payload,
            ["bookingId", "razorpay_payment_id", "razorpay_order_id", "razorpay_signature"],
        )
        verify_razorpay_signature(
            payload["razorpay_order_id"],
            payload["razorpay_payment_id"],
            payload["razorpay_signature"],
        )
        payment = self.mark_payment_success(
            user,
            payload["bookingId"],
            "Razorpay",
            payload.get("method", "Razorpay Checkout"),
            payload["razorpay_payment_id"],
            existing_order_id=payload["razorpay_order_id"],
        )
        self.send_json({"ok": True, "payment": payment, "state": read_state()})

    def handle_payment_webhook(self):
        if not RAZORPAY_WEBHOOK_SECRET:
            self.send_json({"error": "Razorpay webhook secret is not configured."}, status=400)
            return

        raw_body = self.read_raw_body()
        signature = self.headers.get("X-Razorpay-Signature", "")
        expected = hmac.new(
            RAZORPAY_WEBHOOK_SECRET.encode("utf-8"),
            raw_body,
            hashlib.sha256,
        ).hexdigest()
        if not hmac.compare_digest(expected, signature):
            self.send_json({"error": "Invalid webhook signature."}, status=403)
            return

        event = json.loads(raw_body.decode("utf-8") or "{}")
        if event.get("event") == "payment.captured":
            entity = event.get("payload", {}).get("payment", {}).get("entity", {})
            booking_id = entity.get("notes", {}).get("bookingId")
            if booking_id:
                self.mark_payment_success(
                    {"role": "admin", "email": ""},
                    booking_id,
                    "Razorpay Webhook",
                    entity.get("method", "Razorpay"),
                    entity.get("id", ""),
                    existing_order_id=entity.get("order_id"),
                )

        self.send_json({"ok": True})

    def mark_payment_success(self, user, booking_id, provider, method, transaction_id, existing_order_id=None):
        initialize_database()
        with get_connection() as connection:
            booking = connection.execute(
                "SELECT * FROM bookings WHERE id = ?",
                (booking_id,),
            ).fetchone()
            if not booking:
                raise ValueError("Booking not found.")
            if user["role"] == "customer" and booking["email"].lower() != user["email"].lower():
                raise PermissionError("Payment access denied.")

            payment = {
                "id": make_id(connection, "payments", "PAY"),
                "bookingId": booking["id"],
                "provider": provider,
                "method": method,
                "transactionId": transaction_id,
                "amount": booking["total"],
                "status": "Paid",
                "createdAt": now_iso(),
            }
            connection.execute(
                "UPDATE bookings SET paymentStatus = ?, status = ? WHERE id = ?",
                ("Paid", "Confirmed", booking["id"]),
            )
            if existing_order_id:
                update_cursor = connection.execute(
                    "UPDATE payments SET status = ?, transactionId = ? WHERE bookingId = ? AND transactionId = ?",
                    ("Paid", transaction_id, booking["id"], existing_order_id),
                )
                if update_cursor.rowcount == 0:
                    connection.execute(
                        """
                        INSERT INTO payments (id, bookingId, provider, method, transactionId, amount, status, createdAt)
                        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                        """,
                        tuple(payment[column] for column in TABLES["payments"]),
                    )
            else:
                connection.execute(
                    """
                    INSERT INTO payments (id, bookingId, provider, method, transactionId, amount, status, createdAt)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    tuple(payment[column] for column in TABLES["payments"]),
                )
            queue_notification(
                connection,
                "Email",
                booking["email"],
                f"Payment confirmed - {booking['id']}",
                f"Payment of INR {booking['total']} was received through {provider}.",
            )
            connection.commit()
        return payment

    def handle_upload(self):
        assert_role(self.headers, {"admin"})
        payload = self.read_json_body()
        require_fields(payload, ["entityType", "entityId", "fileName", "dataUrl"])
        if payload["entityType"] not in {"package", "destination"}:
            raise ValueError("Upload entityType must be package or destination.")

        try:
            header, encoded = payload["dataUrl"].split(",", 1)
            file_bytes = base64.b64decode(encoded, validate=True)
        except (ValueError, binascii.Error) as error:
            raise ValueError("Invalid upload data URL.") from error

        mime_type = payload.get("mimeType") or header.replace("data:", "").split(";")[0]
        if mime_type not in ALLOWED_UPLOAD_MIME_TYPES:
            raise ValueError("Only JPEG, PNG, WebP, or GIF image uploads are allowed.")
        if not file_bytes or len(file_bytes) > MAX_UPLOAD_BYTES:
            raise ValueError("Upload image must be between 1 byte and 3 MB.")

        UPLOAD_DIR.mkdir(exist_ok=True)
        safe_name = "".join(
            char for char in Path(payload["fileName"]).name if char.isalnum() or char in "._-"
        )
        stored_name = f"{secrets.token_hex(8)}-{safe_name or 'upload.bin'}"
        stored_path = UPLOAD_DIR / stored_name
        stored_path.write_bytes(file_bytes)
        public_path = f"/uploads/{stored_name}"

        initialize_database()
        with get_connection() as connection:
            upload = {
                "id": make_id(connection, "upload_files", "UPL"),
                "entityType": payload["entityType"],
                "entityId": payload["entityId"],
                "originalName": safe_name,
                "storedPath": public_path,
                "mimeType": mime_type,
                "size": len(file_bytes),
                "uploadedAt": now_iso(),
            }
            connection.execute(
                """
                INSERT INTO upload_files
                (id, entityType, entityId, originalName, storedPath, mimeType, size, uploadedAt)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                """,
                tuple(upload[column] for column in TABLES["upload_files"]),
            )
            connection.commit()

        self.send_json({"upload": upload, "url": public_path}, status=201)

    def handle_patch_record(self, resource, record_id, payload):
        allowed = {
            "packages": {"status", "title", "destination", "type", "duration", "guests", "rating", "price", "image", "description"},
            "destinations": {"status", "name", "country", "description", "image"},
            "bookings": {"status", "paymentStatus"},
            "enquiries": {"status"},
            "reviews": {"status"},
        }
        updates = {key: value for key, value in payload.items() if key in allowed[resource]}
        if not updates:
            raise ValueError("No valid fields to update.")

        set_clause = ", ".join(f"{key} = ?" for key in updates)
        values = list(updates.values()) + [record_id]
        initialize_database()
        with get_connection() as connection:
            connection.execute(f"UPDATE {resource} SET {set_clause} WHERE id = ?", values)
            connection.commit()

        self.send_json({"ok": True, "state": read_state()})

    def read_json_body(self):
        raw_body = self.read_raw_body()
        if not raw_body:
            return {}
        return json.loads(raw_body.decode("utf-8"))

    def read_raw_body(self):
        content_length = int(self.headers.get("Content-Length", "0"))
        return self.rfile.read(content_length)

    def send_json(self, payload, status=200):
        body = json.dumps(payload).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def send_binary(self, body, content_type, filename):
        self.send_response(200)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Disposition", f'attachment; filename="{filename}"')
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def translate_path(self, path):
        parsed_path = urlparse(path)
        safe_path = parsed_path.path.lstrip("/")
        if not safe_path:
            safe_path = "index.html"
        return str((ROOT_DIR / safe_path).resolve())


def main():
    initialize_database()
    mimetypes.add_type("text/javascript", ".js")
    server = ThreadingHTTPServer((HOST, PORT), TourPlannerHandler)
    print(f"Tour Planner India running at http://{HOST}:{PORT}")
    print(f"SQLite database: {DB_PATH}")
    server.serve_forever()


if __name__ == "__main__":
    main()
