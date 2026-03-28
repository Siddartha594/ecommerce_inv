from typing import List, Optional

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from ..auth import get_current_user
from ..database import get_db
from ..models import User, UserRole, UserSession
from ..schemas import UserSessionOut

router = APIRouter()


@router.get("", response_model=List[UserSessionOut])
def get_sessions(
    action: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    query = db.query(UserSession)
    if current_user.role == UserRole.customer:
        query = query.filter(UserSession.user_id == current_user.id)
    if action:
        query = query.filter(UserSession.action == action)
    return query.order_by(UserSession.created_at.desc(), UserSession.id.desc()).limit(200).all()
