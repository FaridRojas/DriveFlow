pipeline {
    agent { label 'driveflow-linux' }
    options { skipDefaultCheckout(); disableConcurrentBuilds(); timeout(time: 50, unit: 'MINUTES'); timestamps() }
    environment { DOCKER_HOST = 'unix:///var/run/docker.sock'; NG_CLI_ANALYTICS = 'false' }
    stages {
        stage('Código local') { steps { checkout scm } }
        stage('Herramientas') { steps { sh 'test "$(node -v)" = v24.18.1 && test "$(npm -v)" = 11.19.0 && docker version && docker compose version' } }
        stage('Angular, Java y PostgreSQL') { steps { sh 'bash infra/ci-test.sh' } }
        stage('Calidad') { steps { withCredentials([string(credentialsId: 'driveflow-sonar', variable: 'SONAR_TOKEN')]) { sh 'sonar-scanner -Dsonar.host.url=http://127.0.0.1:19000 -Dsonar.qualitygate.wait=true -Dsonar.qualitygate.timeout=300' } } }
        stage('Imagen local') { steps { sh 'docker build -t driveflow:$(git rev-parse HEAD) .' } }
        stage('Seguridad') { steps { sh 'trivy image --severity HIGH,CRITICAL --exit-code 1 postgres:17.10-alpine && trivy fs --scanners vuln,secret --severity HIGH,CRITICAL --exit-code 1 . && trivy image --severity HIGH,CRITICAL --exit-code 1 driveflow:$(git rev-parse HEAD)' } }
        stage('Ensayo local') { steps { sh 'bash infra/ci-demo.sh' } }
    }
    post { always { junit allowEmptyResults: true, testResults: 'backend/build/test-results/test/*.xml'; archiveArtifacts allowEmptyArchive: true, artifacts: 'backend/build/reports/jacoco/**,frontend/coverage/**' } }
}

