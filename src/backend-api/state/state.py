import typing
import logging

logger = logging.getLogger(__name__)

class State: # pylint: disable=too-many-instance-attributes
    "Tracking and controlling the state."

    previous_response_id: str
    next_action: typing.Literal["user_interaction", "computer_call_output"] = ""
    previous_computer_id: str = ""
    computer_action: str = ""
    computer_action_args: dict = {}
    pending_safety_checks: list = []
    reasoning_summary: str = ""
    message: str = ""

    def __init__(self, response):
        assert response.status == "completed"
        self.previous_response_id = response.id

        # If the item is a computer call, setting the next action and passing the action arguments.
        for item in response.output:
            if item.type == "computer_call":
                self.next_action = "computer_call_output"
                self.previous_computer_id = item.call_id
                self.computer_action = item.action.type
                self.computer_action_args = {k: v for k, v in vars(item.action).items() if k != "type"}
                self.pending_safety_checks = item.pending_safety_checks
            elif item.type == "reasoning":
                self.reasoning_summary = "".join([summary.text for summary in item.summary])
            elif item.type == "message":
                self.next_action = "user_interaction"
                self.message += item.content[-1].text
            else:
                raise NotImplementedError(f"Unsupported response output type '{item.type}'.")
