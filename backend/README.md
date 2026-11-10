# funeral_collection_system

Minimal Spring Boot project — ready to build and run locally.

Prerequisites
- JDK 25 installed (or update pom.xml java.version)
- Maven or use the included Maven wrapper (mvnw / mvnw.cmd)

Quick commands
- Build (package): ./mvnw -DskipTests package  (or mvn -DskipTests package)
- Run app: ./run.sh  (Windows: run.bat)
- Run tests: ./test.sh  (Windows: test.bat)

Useful notes
- Tests use an in-memory H2 DB (src/test/resources/application.properties).
- JAVA_HOME should point to a JDK installation for running the app.
