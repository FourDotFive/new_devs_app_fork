from decimal import Decimal, ROUND_HALF_UP
from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Dict, Any, List, Optional
from sqlalchemy import text
from app.services.cache import get_revenue_summary
from app.core.auth import authenticate_request as get_current_user
from app.core.database_pool import db_pool

router = APIRouter()

@router.get("/dashboard/properties")
async def get_dashboard_properties(
    current_user: dict = Depends(get_current_user)
) -> List[Dict[str, str]]:

    tenant_id = getattr(current_user, "tenant_id", "default_tenant") or "default_tenant"

    if not db_pool.session_factory:
        await db_pool.initialize()

    async with db_pool.get_session() as session:
        result = await session.execute(
            text("SELECT id, name FROM properties WHERE tenant_id = :tenant_id ORDER BY id"),
            {"tenant_id": tenant_id}
        )
        return [{"id": row.id, "name": row.name} for row in result]

@router.get("/dashboard/summary")
async def get_dashboard_summary(
    property_id: str,
    month: Optional[int] = Query(None, ge=1, le=12),
    year: Optional[int] = Query(None, ge=2000, le=2100),
    current_user: dict = Depends(get_current_user)
) -> Dict[str, Any]:
    
    tenant_id = getattr(current_user, "tenant_id", "default_tenant") or "default_tenant"
    
    if (month is None) != (year is None):
        raise HTTPException(status_code=400, detail="month and year must be sent together")

    revenue_data = await get_revenue_summary(property_id, tenant_id, month, year)
    
    # Round the exact sum once; sent as a string so JSON does not turn it into a float
    total_revenue = Decimal(revenue_data['total']).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
    
    # Change against the previous month; None when there is nothing to compare with
    change_percent = None
    if month and year:
        prev_month, prev_year = (month - 1, year) if month > 1 else (12, year - 1)
        previous = Decimal((await get_revenue_summary(property_id, tenant_id, prev_month, prev_year))['total'])
        if previous:
            change = (Decimal(revenue_data['total']) - previous) / previous * 100
            change_percent = int(change.quantize(Decimal("1"), rounding=ROUND_HALF_UP))
    
    return {
        "property_id": revenue_data['property_id'],
        "total_revenue": str(total_revenue),
        "currency": revenue_data['currency'],
        "reservations_count": revenue_data['count'],
        "change_percent": change_percent
    }
