from sqlalchemy.orm import Session

from my_app.database.generic_repo import Repository
from my_app.database.models.example import ExampleModel
from my_app.modules.example.schema import ExampleCreate, ExampleOut


class ExampleService(Repository[ExampleModel]):
    def __init__(self, session: Session):
        super().__init__(session, ExampleModel)

    def create_example(self, create_dto: ExampleCreate) -> ExampleOut:
        entity = self.create(
            some_column=create_dto.some_column,
            some_column2=create_dto.some_column2,
        )
        return ExampleOut.model_validate(entity)

    def get_example_by_id(self, id: str) -> ExampleOut | None:
        entity = self.get(id)
        return None if entity is None else ExampleOut.model_validate(entity)

    def get_examples(self) -> list[ExampleOut]:
        entities = self.find_many()
        return [ExampleOut.model_validate(entity) for entity in entities]
