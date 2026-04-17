package com.tonnom.tickets.gatewayservice.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Primary;
import org.springframework.security.oauth2.jwt.JwtValidators;
import org.springframework.security.oauth2.jwt.NimbusReactiveJwtDecoder;
import org.springframework.security.oauth2.jwt.ReactiveJwtDecoder;

/**
 * Dans Docker, {@code issuer-uri=http://localhost:8180/...} force la découverte OIDC vers
 * {@code localhost} à l'intérieur du conteneur (mauvaise cible). Si {@code jwk-set-uri}
 * est défini (ex. http://keycloak:8180/.../certs), on charge les JWK via ce réseau interne
 * et on valide toujours l'émetteur attendu ({@code issuer-uri}, celui des tokens navigateur).
 */
@Configuration
@ConditionalOnProperty(prefix = "spring.security.oauth2.resourceserver.jwt", name = "jwk-set-uri")
public class JwtDecoderWhenJwkSetUriConfig {

    @Bean
    @Primary
    public ReactiveJwtDecoder reactiveJwtDecoderOverJwkSetUri(
            @Value("${spring.security.oauth2.resourceserver.jwt.jwk-set-uri}") String jwkSetUri,
            @Value("${spring.security.oauth2.resourceserver.jwt.issuer-uri}") String issuerUri) {
        NimbusReactiveJwtDecoder decoder = NimbusReactiveJwtDecoder.withJwkSetUri(jwkSetUri).build();
        decoder.setJwtValidator(JwtValidators.createDefaultWithIssuer(issuerUri));
        return decoder;
    }
}
