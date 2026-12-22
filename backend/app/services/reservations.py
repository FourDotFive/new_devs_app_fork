from datetime import datetime
from decimal import Decimal
from typing import Dict, Any, List

async def calculate_monthly_revenue(property_id: str, tenant_id: str, month: int, year: int) -> Dict[str, Any]:
    """
    Calculates revenue for a specific month, in the property's own timezone.
    """
    from sqlalchemy import text
    from app.core.database_pool import db_pool

    start_date = datetime(year, month, 1)
    if month < 12:
        end_date = datetime(year, month + 1, 1)
    else:
        end_date = datetime(year + 1, 1, 1)

    if not db_pool.session_factory:
        await db_pool.initialize()

    async with db_pool.get_session() as session:
        # AT TIME ZONE turns the property's local midnight into the matching UTC moment
        query = text("""
            SELECT
                COALESCE(SUM(r.total_amount), 0) as total_revenue,
                COUNT(*) as reservation_count
            FROM reservations r
            JOIN properties p ON p.id = r.property_id AND p.tenant_id = r.tenant_id
            WHERE r.property_id = :property_id
            AND r.tenant_id = :tenant_id
            AND r.check_in_date >= CAST(:start_date AS timestamp) AT TIME ZONE p.timezone
            AND r.check_in_date < CAST(:end_date AS timestamp) AT TIME ZONE p.timezone
        """)

        result = await session.execute(query, {
            "property_id": property_id,
            "tenant_id": tenant_id,
            "start_date": start_date,
            "end_date": end_date
        })
        row = result.fetchone()

    return {
        "property_id": property_id,
        "tenant_id": tenant_id,
        "total": str(row.total_revenue),
        "currency": "USD",
        "count": row.reservation_count
    }

async def calculate_total_revenue(property_id: str, tenant_id: str) -> Dict[str, Any]:
    """
    Aggregates revenue from database.
    """
    from sqlalchemy import text
    from app.core.database_pool import db_pool

    if not db_pool.session_factory:
        await db_pool.initialize()

    async with db_pool.get_session() as session:
        query = text("""
            SELECT 
                property_id,
                SUM(total_amount) as total_revenue,
                COUNT(*) as reservation_count
            FROM reservations 
            WHERE property_id = :property_id AND tenant_id = :tenant_id
            GROUP BY property_id
        """)

        result = await session.execute(query, {
            "property_id": property_id, 
            "tenant_id": tenant_id
        })
        row = result.fetchone()

    if row:
        total_revenue = Decimal(str(row.total_revenue))
        return {
            "property_id": property_id,
            "tenant_id": tenant_id,
            "total": str(total_revenue),
            "currency": "USD", 
            "count": row.reservation_count
        }

    # No reservations found for this property
    return {
        "property_id": property_id,
        "tenant_id": tenant_id,
        "total": "0.00",
        "currency": "USD",
        "count": 0
    }
