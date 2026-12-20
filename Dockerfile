ARG RUNTIME_IMAGE=eclipse-temurin:21.0.12_8-jre-jammy
FROM ${RUNTIME_IMAGE}
WORKDIR /opt/driveflow
COPY --chown=10001:10001 backend/build/libs/driveflow-0.1.0.jar app.jar
USER 10001:10001
ENV DF_BIND=0.0.0.0 DF_PORT=18443
ENTRYPOINT ["java","-XX:MaxRAMPercentage=65","-jar","app.jar"]

