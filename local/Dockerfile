FROM ubuntu:24.04@sha256:541f4bc68ba6724c7bbf055e3f8e9fd1be134f690a5521a22e7904249ed82f09
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates curl socat tar gzip unzip file procps iproute2 && rm -rf /var/lib/apt/lists/*
USER ubuntu
WORKDIR /home/ubuntu
ENV HOME=/home/ubuntu PATH=/home/ubuntu/.local/bin:$PATH
CMD ["sh","-ec","if ! command -v meko >/dev/null; then curl -fsSL https://mekodata.ai/install.sh -o /tmp/install.sh && sh /tmp/install.sh --no-service; fi; meko start; meko ui stop; meko status; exec socat TCP-LISTEN:17777,reuseaddr,fork TCP:127.0.0.1:7777"]


