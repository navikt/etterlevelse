package no.nav.data.etterlevelse.krav.domain.egenDefinertSporsmal;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import no.nav.data.etterlevelse.krav.dto.egenDefinertSporsmal.EgenDefinertSporsmalRequest;
import no.nav.data.etterlevelse.krav.dto.egenDefinertSporsmal.EgenDefinertSporsmalResponse;

import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class EgenDefinertSporsmal {
    private int id;

    @Builder.Default
    private SporsmalType sporsmalType = SporsmalType.UNDEFINED;

    private String sporsmal;

    @Builder.Default
    private KonsekvensType konsekvensVedJa = KonsekvensType.INGEN_KONSEKVENS;
    private Boolean kreverBegrunnelseVedJa;

    @Builder.Default
    private KonsekvensType konsekvensVedNei = KonsekvensType.INGEN_KONSEKVENS;
    private Boolean kreverBegrunnelseVedNei;

    private List<EgenDefinertSvar> svarAlternativer;

    public static EgenDefinertSporsmal fromRequest(EgenDefinertSporsmalRequest request) {
        return EgenDefinertSporsmal.builder()
                .id(request.getId())
                .sporsmalType(request.getSporsmalType())
                .sporsmal(request.getSporsmal())
                .konsekvensVedJa(request.getKonsekvensVedJa() != null ? request.getKonsekvensVedJa() : KonsekvensType.INGEN_KONSEKVENS)
                .kreverBegrunnelseVedJa(request.getKreverBegrunnelseVedJa())
                .konsekvensVedNei(request.getKonsekvensVedNei() != null ? request.getKonsekvensVedNei() : KonsekvensType.INGEN_KONSEKVENS)
                .kreverBegrunnelseVedNei(request.getKreverBegrunnelseVedNei())
                .svarAlternativer(request.getSvarAlternativer())
                .build();
    }

    public EgenDefinertSporsmalResponse toResponse() {
        return EgenDefinertSporsmalResponse.builder()
                .id(id)
                .sporsmalType(sporsmalType)
                .sporsmal(sporsmal)
                .konsekvensVedJa(konsekvensVedJa)
                .kreverBegrunnelseVedJa(kreverBegrunnelseVedJa)
                .konsekvensVedNei(konsekvensVedNei)
                .kreverBegrunnelseVedNei(kreverBegrunnelseVedNei)
                .svarAlternativer(svarAlternativer)
                .build();
    }
}
