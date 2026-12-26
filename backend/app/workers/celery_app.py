from celery import Celery
from kombu import Queue

from app.core.config import get_settings

settings = get_settings()

celery_app = Celery(
    "geoforest_monitoring", broker=settings.redis_url, backend=settings.redis_url
)

celery_app.conf.update(
    task_default_queue="light",
    task_queues=(Queue("light"), Queue("spatial"), Queue("report")),
    task_track_started=True,
    task_serializer="json",
    result_serializer="json",
    accept_content=["json"],
    timezone="Asia/Jakarta",
    enable_utc=True,
    result_expires=86400,
)