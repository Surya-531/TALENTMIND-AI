from fastapi import APIRouter, HTTPException, status
from models.schemas import UserCreate, UserLogin, Token, UserOut
from models import store
from utils.auth import hash_password, verify_password, create_access_token
import uuid
from datetime import datetime

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/register", response_model=UserOut)
async def register(user_in: UserCreate):
    # Check duplicate email
    existing = store.find_by_field("users", "email", user_in.email)
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Email already registered",
        )
    user_id = str(uuid.uuid4())
    user = {
        "id": user_id,
        "email": user_in.email,
        "full_name": user_in.full_name,
        "hashed_password": hash_password(user_in.password),
        "created_at": datetime.utcnow().isoformat(),
    }
    store.insert("users", user_id, user)
    return UserOut(id=user_id, email=user.email, full_name=user.full_name)


@router.post("/login", response_model=Token)
async def login(credentials: UserLogin):
    user = store.find_by_field("users", "email", credentials.email)
    if not user or not verify_password(credentials.password, user["hashed_password"]):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
        )
    token = create_access_token({"sub": user["id"], "email": user["email"]})
    return Token(access_token=token)
