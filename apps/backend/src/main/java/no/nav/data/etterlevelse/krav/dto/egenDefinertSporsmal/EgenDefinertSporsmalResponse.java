package no.nav.data.etterlevelse.krav.dto.egenDefinertSporsmal;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import no.nav.data.etterlevelse.krav.domain.egenDefinertSporsmal.EgenDefinertSvar;
import no.nav.data.etterlevelse.krav.domain.egenDefinertSporsmal.KonsekvensType;
import no.nav.data.etterlevelse.krav.domain.egenDefinertSporsmal.SporsmalType;

import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class EgenDefinertSporsmalResponse {
    private int id;

    @Builder.Default
    private SporsmalType sporsmalType = SporsmalType.UNDEFINED;

    private String sporsmal;

    private KonsekvensType konsekvensVedJa;
    private Boolean kreverBegrunnelseVedJa;

    private KonsekvensType konsekvensVedNei;
    private Boolean kreverBegrunnelseVedNei;

    private List<EgenDefinertSvar> svaralternativer;
}
