FROM maven:3.9-eclipse-temurin-17-alpine AS build
WORKDIR /app
COPY pom.xml .
COPY .mvn .mvn
COPY mvnw .
COPY src src
RUN chmod +x mvnw && ./mvnw -B -DskipTests package \
 && JAR=$(ls /app/target/*.jar | grep -v plain | head -n1) && cp "$JAR" /app/app.jar

FROM eclipse-temurin:17-jre-alpine
RUN apk add --no-cache curl
WORKDIR /app
COPY --from=build /app/app.jar app.jar
EXPOSE 8889
ENTRYPOINT ["java","-jar","/app/app.jar"]
