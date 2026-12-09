FROM python:3.11-slim
ENV HOME=/home/user PATH=/home/user/.local/bin:$PATH PYTHONUNBUFFERED=1 \
    PYTHONDONTWRITEBYTECODE=1 HF_HUB_DISABLE_TELEMETRY=1 OMP_NUM_THREADS=2 MKL_NUM_THREADS=2
RUN useradd -m -u 1000 user
USER user
WORKDIR /home/user/app
COPY --chown=user:user requirements.txt .
RUN pip install --user --no-cache-dir --index-url https://download.pytorch.org/whl/cpu "torch==2.9.1" \
    && pip install --user --no-cache-dir -r requirements.txt
COPY --chown=user:user model_files.py prepare_model.py ./
RUN python prepare_model.py
ENV HF_HUB_OFFLINE=1 TRANSFORMERS_OFFLINE=1
COPY --chown=user:user serve.py runtime.py ./
EXPOSE 7860
CMD ["gunicorn", "--bind", "0.0.0.0:7860", "--workers", "1", "--threads", "2", "--timeout", "55", "runtime:app"]
