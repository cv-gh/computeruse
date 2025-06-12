import openai
import time
import re
import logging

from state.state import State

logger = logging.getLogger(__name__)

class ComputerUseAgent:
    """CUA agent to start and continue task execution"""

    def __init__(self, client, model, computer):
        self.client = client
        self.model = model
        self.computer = computer
        self.state = None

    async def start_task(self, user_message):
        tools = [await self.computer_tool()]
        response = self.client.responses.create(
            model = self.model,
            input = user_message,
            tools = tools,
            truncation = "auto")
        self.state = State(response)

    @property
    def requires_user_input(self):
        return self.state.next_action == "user_interaction"

    @property
    def requires_consent(self):
        return self.state.next_action == "computer_call_output"

    @property
    def pending_safety_checks(self):
        return self.state.pending_safety_checks

    @property
    def reasoning_summary(self):
        return self.state.reasoning_summary

    @property
    def message(self):
        return self.state.message

    async def continue_task(self, user_message=""): # pylint: disable=too-many-branches
        screenshot = ""
        previous_response_id = self.state.previous_response_id
        if self.state.next_action == "computer_call_output":
            action = self.state.computer_action
            action_args = self.state.computer_action_args
            logger.info("%s %s", action, action_args)
            method = getattr(self.computer, action)
            await method(**action_args)
            screenshot = await self.computer.screenshot_base64()
        if self.state.next_action == "computer_call_output":
            next_input = openai.types.responses.response_input_param.ComputerCallOutput(
                type = "computer_call_output",
                call_id = self.state.previous_computer_id,
                output = openai.types.responses.response_input_param.ResponseComputerToolCallOutputScreenshotParam(
                    type = "computer_screenshot",
                    image_url = f"data:image/png;base64,{screenshot}"),
                acknowledged_safety_checks = self.state.pending_safety_checks)
        else:
            next_input = openai.types.responses.response_input_param.Message(
                role = "user",
                content = user_message)
        tools = [await self.computer_tool()]
        self.state = None
        wait_time = 0
        for _ in range(10):
            try:
                time.sleep(wait_time)
                next_response = self.client.responses.create(
                    model = self.model,
                    input = [next_input],
                    previous_response_id = previous_response_id,
                    tools = tools,
                    reasoning = { "generate_summary": "concise" },
                    truncation = "auto")
                self.state = State(next_response)
                return
            except openai.RateLimitError as e:
                match = re.search(r"Please try again in (\d+)s", e.message)
                wait_time = int(match.group(1)) if match else 10
                logger.info("Rate limit exceeded. Waiting for %s seconds.", wait_time)
        logger.critical("Max retries exceeded.")

    async def computer_tool(self):
        dimensions = await self.computer.dimensions()
        return openai.types.responses.ComputerToolParam(
            type = "computer_use_preview",
            display_width = dimensions[0],
            display_height = dimensions[1],
            environment = await self.computer.environment()
        )