from app.core.config import Settings


def get_s3_client(settings: Settings):
    import boto3

    return boto3.client(
        "s3",
        endpoint_url=settings.s3_endpoint_url or None,
        aws_access_key_id=settings.s3_access_key or None,
        aws_secret_access_key=settings.s3_secret_key or None,
        region_name=settings.s3_region,
    )


def presigned_download_url(settings: Settings, object_key: str, expires_seconds: int = 3600) -> str:
    client = get_s3_client(settings)
    return client.generate_presigned_url(
        "get_object",
        Params={"Bucket": settings.s3_bucket_name, "Key": object_key},
        ExpiresIn=expires_seconds,
    )