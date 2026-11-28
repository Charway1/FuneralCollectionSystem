package com.example.funeral_collection_system.service.payment;

import com.example.funeral_collection_system.dto.PaymentMethodOption;
import org.springframework.stereotype.Component;

import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.function.Function;
import java.util.stream.Collectors;

@Component
public class PaymentProviderRegistry {

    private final Map<String, PaymentProvider> providers;

    public PaymentProviderRegistry(List<PaymentProvider> providerAdapters) {
        this.providers = providerAdapters.stream().collect(Collectors.toUnmodifiableMap(
                adapter -> normalize(adapter.providerCode()),
                Function.identity(),
                (first, duplicate) -> {
                    throw new IllegalStateException("Duplicate payment provider adapter code");
                }));
    }

    public List<PaymentMethodOption> enabledMethods(String currency) {
        String normalizedCurrency = normalize(currency);
        return providers.values().stream()
                .flatMap(provider -> provider.enabledMethods().stream()
                        .map(option -> new PaymentMethodOption(provider.providerCode(), option.methodCode(),
                                option.displayName(), normalize(option.currency()))))
                .filter(option -> normalizedCurrency.equals(normalize(option.currency())))
                .sorted(Comparator.comparing(PaymentMethodOption::providerCode)
                        .thenComparing(PaymentMethodOption::methodCode))
                .toList();
    }

    public Optional<PaymentProvider> findProvider(String providerCode) {
        return Optional.ofNullable(providers.get(normalize(providerCode)));
    }

    public Optional<PaymentMethodOption> findMethod(String providerCode, String methodCode, String currency) {
        String provider = normalize(providerCode);
        String method = normalize(methodCode);
        String normalizedCurrency = normalize(currency);
        return findProvider(provider).stream()
                .flatMap(adapter -> adapter.enabledMethods().stream())
                .filter(option -> method.equals(normalize(option.methodCode()))
                        && normalizedCurrency.equals(normalize(option.currency())))
                .findFirst();
    }

    private static String normalize(String value) {
        return value == null ? "" : value.trim().toUpperCase(Locale.ROOT);
    }
}
