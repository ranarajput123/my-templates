from typing import Any, override

from flask.json.provider import DefaultJSONProvider
from pydantic import BaseModel


class PydanticJSONProvider(DefaultJSONProvider):
    @override
    def default(self, o: Any) -> Any:  # type: ignore[override]
        if isinstance(o, BaseModel):
            return o.model_dump()
        if isinstance(o, list | tuple) and o and isinstance(o[0], BaseModel):
            return [item.model_dump() for item in o]  # type: ignore
        return super().default(o)
