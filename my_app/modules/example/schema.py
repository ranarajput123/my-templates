from __future__ import annotations

from pydantic import BaseModel, ConfigDict, Field


class ExampleCreate(BaseModel):
    some_column: str = Field(..., min_length=1, max_length=120)
    some_column2: str | None = Field(None, max_length=500)


class ExampleOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    some_column: str
    some_column2: str | None = None
