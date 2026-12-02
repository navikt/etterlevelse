package no.nav.data.etterlevelse.krav.dto.egenDefinertSporsmal;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.experimental.FieldNameConstants;
import no.nav.data.common.validator.Validated;
import no.nav.data.common.validator.Validator;
import no.nav.data.etterlevelse.krav.domain.egenDefinertSporsmal.EgenDefinertSvar;
import no.nav.data.etterlevelse.krav.domain.egenDefinertSporsmal.KonsekvensType;
import no.nav.data.etterlevelse.krav.domain.egenDefinertSporsmal.SporsmalType;

import java.util.List;

import static org.apache.commons.lang3.StringUtils.trimToNull;

@Data
@Builder
@FieldNameConstants
@NoArgsConstructor
@AllArgsConstructor
public class EgenDefinertSporsmalRequest implements Validated {
    private int id;

    @Builder.Default
    private SporsmalType sporsmalType = SporsmalType.UNDEFINED;

    private String sporsmal;

    private KonsekvensType konsekvensVedJa;
    private Boolean kreverBegrunnelseVedJa;

    private KonsekvensType konsekvensVedNei;
    private Boolean kreverBegrunnelseVedNei;

    private List<EgenDefinertSvar> svaralternativer;

    @Override
    public void format() {
        setSporsmal(trimToNull(sporsmal));
    }

    @Override
    public void validateFieldValues(Validator<?> validator) {
        validator.checkBlank(Fields.sporsmal, sporsmal);
        if (id < 0) {
            validator.addError(Fields.id, "NEGATIVE_ID", "Id cannot be negative");
        }
        if (sporsmalType == null || sporsmalType == SporsmalType.UNDEFINED) {
            validator.addError(Fields.sporsmalType, "NULL_SPORSMAL_TYPE", "SporsmalType cannot be null or UNDEFINED");
        } else if (sporsmalType == SporsmalType.FLER_VALG_MED_ET_SVAR || sporsmalType == SporsmalType.FLER_VALG_MED_FLERE_SVAR) {
            if (svaralternativer == null || svaralternativer.isEmpty()) {
                validator.addError(Fields.svaralternativer, "NULL_SVARALTERNATIVER", "Svaralternativer cannot be null or empty for FLER_VALG sporsmal");
            }
        }
    }
}
