package org.acme.security;

import jakarta.validation.constraints.NotEmpty;
import java.util.Set;

public record RolesRequest(@NotEmpty Set<TradingRole> roles) {}
