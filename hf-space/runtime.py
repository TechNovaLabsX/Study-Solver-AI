"""Load once per Space worker; no runtime Hub calls or remote code."""
import os
from threading import Thread
from model_files import MODEL_DIRECTORY
from serve import KEY_RE, InputTooLong, build_app

STATE = {"label": "disabled", "model": None}
KEY = os.environ.get("STUDY_SPACE_SHARED_SECRET", "")


def start_model():
    try:
        import torch
        from transformers import AutoModelForCausalLM, AutoTokenizer
        torch.set_num_threads(2)
        torch.set_num_interop_threads(1)
        tokenizer = AutoTokenizer.from_pretrained(
            MODEL_DIRECTORY, local_files_only=True, trust_remote_code=False
        )
        model = AutoModelForCausalLM.from_pretrained(
            MODEL_DIRECTORY, local_files_only=True, trust_remote_code=False,
            use_safetensors=True, low_cpu_mem_usage=True, torch_dtype=torch.float32,
        ).eval()
        STATE.update(model=(torch, tokenizer, model), label="ready")
    except Exception:
        # Error details may contain local paths; health stays generic.
        STATE.update(label="unavailable")


def infer(messages, max_tokens):
    torch, tokenizer, model = STATE["model"]
    inputs = tokenizer.apply_chat_template(
        messages, tokenize=True, add_generation_prompt=True, return_dict=True, return_tensors="pt"
    )
    context = int(inputs["input_ids"].shape[-1])
    if context > 2400:
        raise InputTooLong()
    with torch.inference_mode():
        output = model.generate(
            **inputs, max_new_tokens=max_tokens, do_sample=False, max_time=15.0
        )
    return tokenizer.decode(output[0][context:], skip_special_tokens=True).strip()


if KEY_RE.fullmatch(KEY):
    STATE.update(label="warming")
    Thread(target=start_model, name="study-model-init", daemon=True).start()

app = build_app(key=KEY, readiness=lambda: STATE["label"], inference=infer)
