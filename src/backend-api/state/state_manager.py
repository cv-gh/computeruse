import logging
from state.state import State
logger = logging.getLogger(__name__)

class StateManager:
    def __init__(self):
        self._states: dict[str, State] = {}

    def add_state(self, user_id: str, response):
        self._states[user_id] = State(response)
        logger.debug(f"Added state for user {user_id}")

    def get_state(self, user_id: str) -> State | None:
        return self._states.get(user_id)

    def has_state(self, user_id: str) -> bool:
        return user_id in self._states

    def remove_state(self, user_id: str):
        if user_id in self._states:
            del self._states[user_id]
            logger.debug(f"Removed state for user {user_id}")
