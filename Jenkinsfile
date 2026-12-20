pipeline {
    agent { label 'driveflow-linux' }
    options { skipDefaultCheckout(); disableConcurrentBuilds(); timeout(time: 50, unit: 'MINUTES'); timestamps() }
    environment { DOCKER_HOST = 'unix:///var/run/docker.sock'; NG_CLI_ANALYTICS = 'false' }
    stages {
        stage('Código local') { steps {
            checkout scm
            dir('build/candidate') { deleteDir() }
            dir('reports') { deleteDir() }
            sh 'node infra/stage.mjs'
        } }
        stage('Herramientas') { steps { sh 'test "$(node -v)" = v24.18.1 && test "$(npm -v)" = 11.19.0 && docker version && docker compose version' } }
        stage('Angular, Java y PostgreSQL') { steps { dir('build/candidate') { sh 'bash infra/ci-test.sh' } } }
        stage('Calidad') { steps { dir('build/candidate') { withCredentials([string(credentialsId: 'driveflow-sonar', variable: 'SONAR_TOKEN')]) { sh 'sonar-scanner -Dsonar.scm.exclusions.disabled=true -Dsonar.host.url=http://127.0.0.1:19000 -Dsonar.qualitygate.wait=true -Dsonar.qualitygate.timeout=300' } } } }
        stage('Imagen local') { steps { dir('build/candidate') { sh 'docker build --build-arg RUNTIME_IMAGE=driveflow/java:21-demo -t driveflow:$(git rev-parse HEAD)-demo .' } } }
        stage('Identidad de la imagen') { steps {
            sh 'mkdir -p reports && docker image inspect --format "{{.Id}}" driveflow:$(git rev-parse HEAD)-demo > reports/image-id.txt'
        } }
        stage('Seguridad') { steps { sh 'bash infra/scan.sh' } }
        stage('Ensayo local') { steps { dir('build/candidate') { sh 'bash infra/ci-demo.sh' } } }
        stage('Demo privada') { steps { dir('build/candidate') { sh 'bash infra/local-demo.sh deploy' } } }
    }
    post { always { junit allowEmptyResults: true, testResults: 'build/candidate/backend/build/test-results/test/*.xml,build/candidate/frontend/coverage/angular.xml'; archiveArtifacts allowEmptyArchive: true, artifacts: 'build/candidate/backend/build/reports/jacoco/**,build/candidate/frontend/coverage/**,reports/*.json,reports/image-id.txt,build/candidate/evidence/**' } }
}

