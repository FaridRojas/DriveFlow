FROM postgres:17.12-alpine@sha256:84962f84a57fd2e6333de040999ad81cb6497e10bbf428579955fec06c5db325
# Mantener el arranque sin privilegios. No se necesita el conmutador de usuario.
RUN apk upgrade --no-cache busybox busybox-binsh ssl_client && unlink /usr/local/bin/gosu
USER postgres
