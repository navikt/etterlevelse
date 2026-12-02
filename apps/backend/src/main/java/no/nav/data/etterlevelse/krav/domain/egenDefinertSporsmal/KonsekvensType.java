package no.nav.data.etterlevelse.krav.domain.egenDefinertSporsmal;

import com.fasterxml.jackson.annotation.JsonProperty;

public enum KonsekvensType {
    @JsonProperty("INGEN_KONSEKVENS")
    INGEN_KONSEKVENS,
    @JsonProperty("OPPFYLT")
    OPPFYLT,
    @JsonProperty("IKKE_RELEVANT")
    IKKE_RELEVANT,
    @JsonProperty("IKKE_OPPFYLT")
    IKKE_OPPFYLT,
}
