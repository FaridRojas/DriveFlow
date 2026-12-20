pipeline {
    agent { label 'driveflow-linux' }
    options { disableConcurrentBuilds(); timeout(time: 50, unit: 'MINUTES'); timestamps() }
    environment { DOCKER_HOST = 'unix:///var/run/docker.sock'; NG_CLI_ANALYTICS = 'false' }
    stages {
        stage('Herramientas') { steps { sh 'test "$(node -v)" = v24.18.1 && test "$(npm -v)" = 11.19.0 && docker version && docker compose version' } }
        stage('Angular, Java y PostgreSQL') { steps { sh 'bash infra/ci-test.sh' } }
        stage('Calidad') { steps { withSonarQubeEnv('DriveFlow') { sh 'sonar-scanner' }; timeout(time: 5, unit: 'MINUTES'){waitForQualityGate abortPipeline: true} } }
        stage('Imagen local') { steps { sh 'docker build -t driveflow:$(git rev-parse HEAD) .' } }
        stage('Seguridad') { steps { sh 'trivy fs --scanners vuln,secret --severity HIGH,CRITICAL --exit-code 1 . && trivy image --severity HIGH,CRITICAL --exit-code 1 driveflow:$(git rev-parse HEAD)' } }
        stage('Ensayo local') { steps { sh 'bash infra/ci-demo.sh' } }
    }
    post { always { junit allowEmptyResults: true, testResults: 'backend/build/test-results/test/*.xml'; archiveArtifacts allowEmptyArchive: true, artifacts: 'backend/build/reports/jacoco/**,frontend/coverage/**' } }
}
