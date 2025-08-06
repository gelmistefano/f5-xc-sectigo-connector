FROM python:3.13-slim

WORKDIR /app

RUN apt-get update && \
    apt-get install -y \
    wget \
    gzip

RUN wget https://vesio.azureedge.net/releases/vesctl/0.2.47/vesctl.linux-amd64.gz
RUN gunzip vesctl.linux-amd64.gz
RUN mv vesctl.linux-amd64 /usr/local/bin/vesctl
RUN chmod +x /usr/local/bin/vesctl

# Installa Flask
RUN pip install flask

COPY app.py /app/

ENV F5_API_BASE_URL=https://api.f5.com
ENV VES_P12_PASSWORD=changeme

CMD ["python", "app.py"]
