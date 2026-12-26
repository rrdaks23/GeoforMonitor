from uuid import UUID

from pydantic import BaseModel


class AoiItem(BaseModel):
    id: UUID
    nama: str | None
    skala: str | None
    srid_metric: int
    luas_ha: float | None
    is_sample_data: bool
    centroid: list[float]
    bbox: list[float]


class AoiListResponse(BaseModel):
    items: list[AoiItem]