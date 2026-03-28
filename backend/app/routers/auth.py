from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from ..database import get_db
from ..models import User
from ..schemas import LoginRequest, TokenResponse, UserOut
from ..auth import verify_password, create_access_token, create_session_id, get_current_user
from ..services import ensure_customer_for_user, log_user_activity

router = APIRouter()

@router.post("/login", response_model=TokenResponse)
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == payload.email).first()
    if not user or not verify_password(payload.password, user.password):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid email or password")
    if user.role.value == "customer":
        ensure_customer_for_user(db, user)
    session_id = create_session_id()
    token = create_access_token({"sub": user.id, "role": user.role, "sid": session_id})
    log_user_activity(db, user=user, session_id=session_id, action="login", entity_type="auth", entity_id=user.id)
    db.commit()
    return {"access_token": token, "token_type": "bearer", "user": user}

@router.post("/refresh", response_model=TokenResponse)
def refresh(current_user: User = Depends(get_current_user)):
    session_id = getattr(current_user, "_session_id", None) or create_session_id()
    token = create_access_token({"sub": current_user.id, "role": current_user.role, "sid": session_id})
    return {"access_token": token, "token_type": "bearer", "user": current_user}

@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
def logout(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    session_id = getattr(current_user, "_session_id", None) or create_session_id()
    log_user_activity(
        db,
        user=current_user,
        session_id=session_id,
        action="logout",
        entity_type="auth",
        entity_id=current_user.id,
        is_active=False,
    )
    db.commit()

@router.get("/me", response_model=UserOut)
def me(current_user: User = Depends(get_current_user)):
    return current_user
