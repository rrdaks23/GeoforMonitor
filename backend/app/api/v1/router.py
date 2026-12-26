from fastapi import APIRouter

from app.api.v1 import admin, aoi, auth, jobs, tiles

api_router = APIRouter()
api_router.include_router(auth.router)
api_router.include_router(admin.router)
api_router.include_router(aoi.router)
api_router.include_router(tiles.router)
api_router.include_router(jobs.router)