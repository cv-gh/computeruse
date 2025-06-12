import redis
import pickle
import logging

logger = logging.getLogger(__name__)

class RedisStateManager:
    def __init__(self, host='localhost', port=6379, db=0):
        self.client = redis.Redis(host=host, port=port, db=db)

    def _key(self, user_id: str) -> str:
        return f"user_state:{user_id}"

    def add_state(self, user_id: str, state_obj):
        serialized_state = pickle.dumps(state_obj)
        self.client.set(self._key(user_id), serialized_state)
        logger.debug(f"State for user '{user_id}' stored in Redis.")

    def get_state(self, user_id: str):
        serialized_state = self.client.get(self._key(user_id))
        if serialized_state:
            return pickle.loads(serialized_state)
        return None

    def has_state(self, user_id: str) -> bool:
        return self.client.exists(self._key(user_id)) == 1

    def remove_state(self, user_id: str):
        self.client.delete(self._key(user_id))
        logger.debug(f"State for user '{user_id}' removed from Redis.")
