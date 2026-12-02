package no.nav.data.etterlevelse.krav.domain.egenDefinertSporsmal;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class EgenDefinertSvar {
    private int id;

    private String egenDefinertSvar;

    private KonsekvensType konsekvensAvSvar;

    private Boolean kreverBegrunnelse;
}
