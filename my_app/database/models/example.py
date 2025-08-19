from sqlalchemy.orm import Mapped, mapped_column

from my_app.database.models.base import UUIDStringPKMixin

from . import BaseModel


class ExampleModel(UUIDStringPKMixin, BaseModel):
    __tablename__ = 'example_table'

    some_column: Mapped[str] = mapped_column()
    some_column2: Mapped[str] = mapped_column(nullable=True)
