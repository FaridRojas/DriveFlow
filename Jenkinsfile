pipeline {
    agent { label 'driveflow-linux' }
    options { skipDefaultCheckout(); disableConcurrentBuilds(); timeout(time: 50, unit: 'MINUTES'); timestamps() }
    environment { DOCKER_HOST = 'unix:///var/run/docker.sock'; NG_CLI_ANALYTICS = 'false' }
    stages {
        stage('Código local') { steps { checkout scm } }
        stage('Herramientas') { steps { sh 'test "$(node -v)" = v24.18.1 && test "$(npm -v)" = 11.19.0 && docker version && docker compose version' } }
        stage('Angular, Java y PostgreSQL') { steps { sh 'bash infra/ci-test.sh' } }
        stage('Calidad') { steps { withCredentials([string(credentialsId: 'driveflow-sonar', variable: 'SONAR_TOKEN')]) { sh 'sonar-scanner -Dsonar.host.url=http://127.0.0.1:19000 -Dsonar.qualitygate.wait=true -Dsonar.qualitygate.timeout=300' } } }
        stage('Imagen local') { steps { sh 'docker build --build-arg RUNTIME_IMAGE=driveflow/java:21-demo -t driveflow:$(git rev-parse HEAD)-demo .' } }
        stage('Seguridad') { steps { sh 'bash infra/scan.sh' } }
        stage('Ensayo local') { steps { sh 'bash infra/ci-demo.sh' } }
    }
    post { always { junit allowEmptyResults: true, testResults: 'backend/build/test-results/test/*.xml'; archiveArtifacts allowEmptyArchive: true, artifacts: 'backend/build/reports/jacoco/**,frontend/coverage/**,reports/*.json' } }
}

