package org.acme.security;

import java.util.Set;

public record MeResponse(
        String user,          // upn claim
        Set<String> roles,    // groups claim
        Long expiresAt) {}    // exp claim in seconds since 1970, null when there is no token
