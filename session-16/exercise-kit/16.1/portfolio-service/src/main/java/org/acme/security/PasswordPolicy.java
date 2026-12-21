package org.acme.security;

import jakarta.enterprise.context.ApplicationScoped;
import java.util.regex.Pattern;

@ApplicationScoped
public class PasswordPolicy {

    private static final Pattern STRONG = Pattern.compile(
        "^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[^a-zA-Z\\d]).{8,}$");

    public boolean isStrong(String password) {
        return password != null && STRONG.matcher(password).matches();
    }
}
