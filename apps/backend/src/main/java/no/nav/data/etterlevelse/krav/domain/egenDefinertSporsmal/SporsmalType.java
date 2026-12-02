package no.nav.data.etterlevelse.krav.domain.egenDefinertSporsmal;

import com.fasterxml.jackson.annotation.JsonProperty;

public enum SporsmalType {

    @JsonProperty("UNDEFINED")
    UNDEFINED,
    @JsonProperty("JA_NEI")
    JA_NEI,
    @JsonProperty("FLER_VALG_MED_ET_SVAR")
    FLER_VALG_MED_ET_SVAR,
    @JsonProperty("FLER_VALG_MED_FLERE_SVAR")
    FLER_VALG_MED_FLERE_SVAR,
}
