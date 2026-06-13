import json
import tempfile
import threading
import unittest
import urllib.error
import urllib.request
from datetime import datetime, timedelta
from http.server import ThreadingHTTPServer
from pathlib import Path

import server


class TourPlannerBackendTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.temp_dir = tempfile.TemporaryDirectory()
        cls.original_data_dir = server.DATA_DIR
        cls.original_db_path = server.DB_PATH
        cls.original_upload_dir = server.UPLOAD_DIR
        cls.original_integrations = {
            "RAZORPAY_KEY_ID": server.RAZORPAY_KEY_ID,
            "RAZORPAY_KEY_SECRET": server.RAZORPAY_KEY_SECRET,
            "SMTP_HOST": server.SMTP_HOST,
            "TWILIO_ACCOUNT_SID": server.TWILIO_ACCOUNT_SID,
        }

        root = Path(cls.temp_dir.name)
        server.DATA_DIR = root / "data"
        server.DB_PATH = server.DATA_DIR / "tour_planner_india_test.db"
        server.UPLOAD_DIR = root / "uploads"
        server.RAZORPAY_KEY_ID = ""
        server.RAZORPAY_KEY_SECRET = ""
        server.SMTP_HOST = ""
        server.TWILIO_ACCOUNT_SID = ""
        server.initialize_database()

        cls.httpd = ThreadingHTTPServer(("127.0.0.1", 0), server.TourPlannerHandler)
        cls.base_url = f"http://127.0.0.1:{cls.httpd.server_port}"
        cls.thread = threading.Thread(target=cls.httpd.serve_forever, daemon=True)
        cls.thread.start()

    @classmethod
    def tearDownClass(cls):
        cls.httpd.shutdown()
        cls.httpd.server_close()
        cls.thread.join(timeout=5)
        server.DATA_DIR = cls.original_data_dir
        server.DB_PATH = cls.original_db_path
        server.UPLOAD_DIR = cls.original_upload_dir
        for key, value in cls.original_integrations.items():
            setattr(server, key, value)
        cls.temp_dir.cleanup()

    def request(self, path, method="GET", body=None, token=None):
        data = None
        headers = {}
        if body is not None:
            data = json.dumps(body).encode("utf-8")
            headers["Content-Type"] = "application/json"
        if token:
            headers["Authorization"] = f"Bearer {token}"

        request = urllib.request.Request(
            f"{self.base_url}{path}",
            data=data,
            headers=headers,
            method=method,
        )
        try:
            with urllib.request.urlopen(request, timeout=10) as response:
                body = response.read()
                if "application/json" in response.headers.get("Content-Type", ""):
                    return response.status, json.loads(body.decode("utf-8"))
                return response.status, body
        except urllib.error.HTTPError as error:
            return error.code, json.loads(error.read().decode("utf-8"))

    def login(self, email="admin@tourplannerindia.com", password="admin123", role="admin"):
        status, payload = self.request(
            "/api/auth/login",
            method="POST",
            body={"email": email, "password": password, "role": role},
        )
        self.assertEqual(status, 200, payload)
        return payload["user"]["token"]

    def test_public_state_hides_password_hashes(self):
        status, payload = self.request("/api/state")

        self.assertEqual(status, 200)
        self.assertGreater(len(payload["state"]["packages"]), 0)
        user = payload["state"]["users"][0]
        self.assertNotIn("password", user)
        self.assertNotIn("password_hash", user)
        self.assertNotIn("password_salt", user)

    def test_admin_login_and_role_protection(self):
        admin_token = self.login()

        blocked_status, _ = self.request(
            "/api/auth/login",
            method="POST",
            body={
                "email": "admin@tourplannerindia.com",
                "password": "admin123",
                "role": "customer",
            },
        )
        protected_status, _ = self.request(
            "/api/packages",
            method="POST",
            body={"title": "Blocked Package"},
        )
        reset_status, reset_payload = self.request("/api/reset", method="POST", body={}, token=admin_token)

        self.assertEqual(blocked_status, 400)
        self.assertEqual(protected_status, 403)
        self.assertEqual(reset_status, 200, reset_payload)

    def test_whole_state_write_is_disabled(self):
        status, payload = self.request("/api/state", method="POST", body={"state": {}})

        self.assertEqual(status, 405)
        self.assertIn("CRUD", payload["error"])

    def test_booking_creates_gst_invoice_payment_and_notifications(self):
        travel_date = (datetime.now() + timedelta(days=45)).strftime("%Y-%m-%d")
        status, payload = self.request(
            "/api/bookings",
            method="POST",
            body={
                "name": "Test Traveller",
                "email": "customer@tourplannerindia.com",
                "phone": "+91 98765 43210",
                "packageId": "PKG-1001",
                "travelers": 2,
                "date": travel_date,
                "notes": "Window seat please.",
            },
        )

        self.assertEqual(status, 201, payload)
        booking = payload["booking"]
        self.assertEqual(booking["gstRate"], 5)
        self.assertEqual(booking["total"], booking["subtotal"] + booking["gstAmount"])
        self.assertTrue(
            any(invoice["bookingId"] == booking["id"] for invoice in payload["state"]["invoices"])
        )
        self.assertTrue(
            any(payment["bookingId"] == booking["id"] for payment in payload["state"]["payments"])
        )
        self.assertTrue(
            any(note["recipient"] == "customer@tourplannerindia.com" for note in payload["state"]["notifications"])
        )

    def test_payment_profile_invoice_and_booking_pagination(self):
        customer_token = self.login(
            email="customer@tourplannerindia.com",
            password="customer123",
            role="customer",
        )
        travel_date = (datetime.now() + timedelta(days=60)).strftime("%Y-%m-%d")
        create_status, create_payload = self.request(
            "/api/bookings",
            method="POST",
            body={
                "name": "Payment Test Customer",
                "email": "customer@tourplannerindia.com",
                "phone": "+91 98765 45678",
                "packageId": "PKG-1002",
                "travelers": 1,
                "date": travel_date,
                "notes": "Created for payment API test.",
            },
        )
        self.assertEqual(create_status, 201, create_payload)

        status, bookings_payload = self.request(
            "/api/bookings?search=Payment&page=1&pageSize=1&sort=total&order=desc",
            token=customer_token,
        )
        self.assertEqual(status, 200, bookings_payload)
        self.assertEqual(bookings_payload["pageSize"], 1)

        booking_id = bookings_payload["items"][0]["id"]
        payment_status, payment_payload = self.request(
            "/api/payments/create",
            method="POST",
            body={"bookingId": booking_id},
            token=customer_token,
        )
        invoice_status, invoice_payload = self.request(f"/api/invoices/{booking_id}", token=customer_token)
        pdf_status, _ = self.request(f"/api/invoices/{booking_id}/pdf", token=customer_token)
        profile_status, profile_payload = self.request("/api/profile", token=customer_token)

        self.assertEqual(payment_status, 200, payment_payload)
        self.assertEqual(invoice_status, 200, invoice_payload)
        self.assertEqual(pdf_status, 200)
        self.assertEqual(profile_status, 200, profile_payload)
        self.assertEqual(payment_payload["payment"]["provider"], "Razorpay Demo")
        self.assertEqual(invoice_payload["invoice"]["gstRate"], 5)
        self.assertGreaterEqual(len(profile_payload["bookings"]), 1)

    def test_admin_upload_package_crud_and_package_pagination(self):
        admin_token = self.login()
        upload_status, upload_payload = self.request(
            "/api/uploads",
            method="POST",
            token=admin_token,
            body={
                "entityType": "package",
                "entityId": "PKG-TEST",
                "fileName": "test.png",
                "mimeType": "image/png",
                "dataUrl": "data:image/png;base64,iVBORw0KGgo=",
            },
        )
        create_status, create_payload = self.request(
            "/api/packages",
            method="POST",
            token=admin_token,
            body={
                "id": "PKG-TEST",
                "title": "Test India Package",
                "destination": "Goa",
                "type": "Beach",
                "duration": "3 Days",
                "guests": 4,
                "rating": 4.6,
                "price": 22000,
                "status": "Active",
                "image": upload_payload["url"],
                "description": "A short validated package for backend testing.",
                "itinerary": ["Arrival", "Sightseeing", "Departure"],
            },
        )
        list_status, list_payload = self.request(
            "/api/packages?search=India&page=1&pageSize=2&sort=price&order=asc"
        )

        self.assertEqual(upload_status, 201, upload_payload)
        self.assertTrue(upload_payload["url"].startswith("/uploads/"))
        self.assertEqual(create_status, 201, create_payload)
        self.assertEqual(list_status, 200, list_payload)
        self.assertLessEqual(len(list_payload["items"]), 2)
