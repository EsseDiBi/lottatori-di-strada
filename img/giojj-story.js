/* Fictional tournament dialogue and character history. */
window.GioJJStory = {
  apply({ QUOTES, COUPLE, EPICA, TOR, SCHEDATXT }) {
    const history = [
      "Alle sei GIO JJ chiude il portatile a Milano. Nella stessa borsa tiene il cambio per il campo e un quaderno con le quote della squadra.",
      "Alla vigilia del torneo manca un pallone: l'ultimo è rimasto sul tetto della club house dopo un campanile di Pazzaidea. In premio, in piazza Duomo, c'è un ovale nuovo di zecca."
    ];
    EPICA.giojj = history;
    SCHEDATXT.giojj = [history[0], "Sul quaderno del terzo tempo il rendimento si misura in pinte. Pazzaidea è ancora in debito di una."];
    QUOTES.giojj = {
      intro: ["Un minuto. Salvo il foglio e sono tuo.", "Chi tiene il tempo? Ho il campo alle sette.", "Ci lavoriamo"],
      win: ["Segna tre punti sul quaderno.", "Il prossimo giro lo metto a bilancio.", "Questo ce lo riguardiamo al rallentatore."],
      lose: ["Sul foglio mi veniva diverso.", "Bella. Al ritorno scelgo io il lato.", "Ho ancora la ricevuta del paradenti?"]
    };
    COUPLE.giojj = {
      ugo: {intro:["Ugo, a quanto lo dai un pareggio?"],win:["Chiusi gli scambi, Ugo."],lose:["Quella moneta te la ricompro lunedì."]},
      pazza: {intro:["Il pallone sul tetto ce lo lasciamo, vero?"],win:["Stavolta mira ai pali."],lose:["Gran piede. Adesso però sali tu a prenderlo."]}
    };
    TOR.home.giojj = TOR.home.laura;
    TOR.riv.giojj = "pazza";
    TOR.st.lottatori.giojj = {
      arena: TOR.home.laura, rivale: "pazza", motivo: history[1],
      rivaleq: ["Se vinci tu, dove lo tieni il pallone nuovo?", "Basso, Gio. Stavolta lo tengo basso."],
      finale: [
        "In piazza Duomo GIO JJ posa la coppa accanto alla giacca e si infila il pallone sotto il braccio. Prima di riprendere il tram, guarda la coppa e commenta: «Ci lavoriamo».",
        "Al campo Pazzaidea ha portato una scala. Quando scende dal tetto con il vecchio ovale, per la prima volta la squadra ha anche un pallone di riserva.",
        "Gio apre il quaderno. Alla voce recupero crediti disegna due palloni. Poi passa la penna al capitano e va a spillare il primo giro."
      ]
    };
  }
};

