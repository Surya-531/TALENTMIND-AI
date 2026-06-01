"""
Simple in-memory store for hackathon.
All data lives in Python dicts – no DB required.
"""
from typing import Dict, Any
import threading

_lock = threading.Lock()

_store: Dict[str, Dict[str, Any]] = {
    "users": {},
    "jobs": {},
    "candidates": {},
    "rankings": {},
}


def get_collection(name: str) -> Dict[str, Any]:
    return _store[name]


def insert(collection: str, id: str, data: Dict[str, Any]) -> Dict[str, Any]:
    with _lock:
        _store[collection][id] = data
    return data


def find_by_id(collection: str, id: str) -> Dict[str, Any] | None:
    return _store[collection].get(id)


def find_all(collection: str) -> list[Dict[str, Any]]:
    return list(_store[collection].values())


def find_by_field(collection: str, field: str, value: Any) -> Dict[str, Any] | None:
    for item in _store[collection].values():
        if item.get(field) == value:
            return item
    return None


def update(collection: str, id: str, data: Dict[str, Any]) -> Dict[str, Any] | None:
    with _lock:
        if id in _store[collection]:
            _store[collection][id].update(data)
            return _store[collection][id]
    return None


def delete(collection: str, id: str) -> bool:
    with _lock:
        if id in _store[collection]:
            del _store[collection][id]
            return True
    return False


def count(collection: str) -> int:
    return len(_store[collection])
