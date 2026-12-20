FROM python:3.13-slim
RUN pip install --no-cache-dir gunicorn && mkdir /data && chown 10001 /data
WORKDIR /app
COPY app.py .
COPY public public
ARG FOLIO_MODE=school
ENV FOLIO_MODE=${FOLIO_MODE}
ENV DATA=/data HOME=/tmp
USER 10001
CMD ["gunicorn","--threads","4","--timeout","90","-b","0.0.0.0:8095","app:application"]
HEALTHCHECK --interval=60s --timeout=6s --start-period=15s --retries=3 CMD ["python","-c","import urllib.request; urllib.request.urlopen('http://127.0.0.1:8095/me',timeout=4).read()"]
