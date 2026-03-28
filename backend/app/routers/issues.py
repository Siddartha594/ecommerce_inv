from datetime import date
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from ..auth import get_current_user, require_roles
from ..database import get_db
from ..models import Order, Product, SupportIssue, User, UserRole
from ..schemas import SupportIssueCreate, SupportIssueOut, SupportIssueUpdate

router = APIRouter()


def next_issue_id(db: Session) -> str:
    max_num = 0
    for (issue_id,) in db.query(SupportIssue.id).all():
        if not issue_id or not issue_id.startswith("ISS"):
            continue
        suffix = issue_id[3:]
        if suffix.isdigit():
            max_num = max(max_num, int(suffix))
    return "ISS" + str(max_num + 1).zfill(3)


@router.get("", response_model=List[SupportIssueOut])
def get_issues(
    issue_status: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    q = db.query(SupportIssue)
    if current_user.role == UserRole.customer:
        q = q.filter(SupportIssue.reported_by == current_user.email)
    if issue_status:
        q = q.filter(SupportIssue.status == issue_status)
    return q.order_by(SupportIssue.created_at.desc(), SupportIssue.id.desc()).all()


@router.post("", response_model=SupportIssueOut, status_code=status.HTTP_201_CREATED)
def create_issue(
    payload: SupportIssueCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    product_name = None
    if payload.product_id:
        product = db.query(Product).filter(Product.id == payload.product_id).first()
        if not product:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found")
        product_name = product.name

    if payload.order_id:
        order = db.query(Order).filter(Order.id == payload.order_id).first()
        if not order:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Order not found")
        if current_user.role == UserRole.customer and order.customer_email != current_user.email:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")

    issue = SupportIssue(
        id=next_issue_id(db),
        title=payload.title,
        description=payload.description,
        product_id=payload.product_id,
        product_name=product_name,
        order_id=payload.order_id,
        image_url=payload.image_url,
        reported_by=current_user.email,
        reported_name=current_user.name,
        created_at=date.today(),
        updated_at=date.today(),
    )
    db.add(issue)
    db.commit()
    db.refresh(issue)
    return issue


@router.patch("/{issue_id}", response_model=SupportIssueOut)
def update_issue(
    issue_id: str,
    payload: SupportIssueUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(UserRole.admin, UserRole.support)),
):
    issue = db.query(SupportIssue).filter(SupportIssue.id == issue_id).first()
    if not issue:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Issue not found")
    issue.status = payload.status
    issue.updated_at = date.today()
    db.commit()
    db.refresh(issue)
    return issue
