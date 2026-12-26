import logging
import smtplib
from datetime import datetime, timedelta, timezone
from email.message import EmailMessage

from app.core.config import Settings

logger = logging.getLogger("geoforest_monitoring.mail")

WIB = timezone(timedelta(hours=7))
SUBJECT_TEMPLATE = "[Geoforest_Monitoring] New Access — {nama} ({peran})"


def email_subject(nama: str | None, peran: str | None) -> str:
    return SUBJECT_TEMPLATE.format(nama=nama or "Unknown", peran=peran or "Unknown")


def compact_user_agent(user_agent: str | None, limit: int = 200) -> str:
    return " ".join((user_agent or "").split())[:limit] or "unknown"


class AlertThrottle:
    def __init__(self) -> None:
        self._sent: dict[tuple, bool] = {}

    def allow(self, key, status: str) -> bool:
        marker = (key, status)
        if marker in self._sent:
            return False
        self._sent[marker] = True
        return True


def build_alert_body(
    *,
    nama: str | None,
    peran: str | None,
    kode: str,
    status: str,
    session_id: str,
    user_agent: str,
    accessed_at: datetime,
) -> str:
    timestamp_wib = accessed_at.astimezone(WIB).strftime("%Y-%m-%d %H:%M:%S UTC+7")
    return "\n".join(
        [
            f"Nama: {nama or 'Unknown'}",
            f"Peran: {peran or 'Unknown'}",
            f"KODE: {kode}",
            f"Timestamp (WIB): {timestamp_wib}",
            f"Status: {status}",
            f"Session ID: {session_id}",
            f"User-Agent: {user_agent}",
        ]
    )


class AlertMailer:
    def __init__(self, settings: Settings) -> None:
        self._settings = settings

    def send_access_alert(
        self,
        *,
        nama: str | None,
        peran: str | None,
        kode: str,
        status: str,
        session_id: str,
        user_agent: str,
        accessed_at: datetime,
    ) -> bool:
        subject = email_subject(nama, peran)
        body = build_alert_body(
            nama=nama,
            peran=peran,
            kode=kode,
            status=status,
            session_id=session_id,
            user_agent=user_agent,
            accessed_at=accessed_at,
        )
        settings = self._settings
        if (
            settings.app_env != "production"
            or not settings.smtp_host
            or not settings.owner_notify_email
        ):
            logger.info("access alert (log-only, not sent): %s\n%s", subject, body)
            return False
        message = EmailMessage()
        message["Subject"] = subject
        message["From"] = settings.mail_from
        message["To"] = settings.owner_notify_email
        message.set_content(body)
        try:
            with smtplib.SMTP(
                settings.smtp_host,
                settings.smtp_port,
                timeout=settings.smtp_timeout_seconds,
            ) as smtp:
                if settings.smtp_use_tls:
                    smtp.starttls()
                if settings.smtp_user:
                    smtp.login(settings.smtp_user, settings.smtp_password)
                smtp.send_message(message)
            return True
        except Exception:
            # Mail delivery must never break the access gate request path.
            logger.exception("access alert email failed")
            return False