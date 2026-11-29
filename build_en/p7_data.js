// ---------- data: modules, SM particles, quizzes ----------
var MODULES = [
  {id:"m0", n:"0", t:"Masterclass day: what you will do", min:8},
  {id:"m1", n:"1", t:"The structure of matter and scales", min:12},
  {id:"m2", n:"2", t:"The Standard Model", min:18},
  {id:"m3", n:"3", t:"The LHC and energy", min:15},
  {id:"m4", n:"4", t:"How particles interact with matter: types of detectors", min:18},
  {id:"m5", n:"5", t:"The CMS detector and particle signatures", min:15},
  {id:"m6", n:"6", t:"Tracks in a magnetic field: charge and momentum", min:15},
  {id:"m7", n:"7", t:"Seeing the unseen: neutrinos and missing energy", min:12},
  {id:"m8", n:"8", t:"Invariant mass", min:20},
  {id:"m9", n:"9", t:"W, Z, Higgs and resonances", min:18},
  {id:"m10", n:"10", t:"Event lab", min:25},
  {id:"m11", n:"11", t:"Interpreting the results", min:18},
  {id:"final", n:"F", t:"Final quiz and completion certificate", min:15},
  {id:"teacher", n:"T", t:"Teacher path: planning and running the day", min:30}
];
var SHORT = ["m0", "m5", "m6", "m7", "m8", "m10"];  // pre-masterclass short path

var SM = [
  {s:"u", n:"up", c:"q", m:"≈ 2.2 MeV/c²", q:"+2/3", sp:"1/2", g:"Quark · 1st generation", note:"Found twice in the proton and once in the neutron."},
  {s:"c", n:"charm", c:"q", m:"≈ 1.27 GeV/c²", q:"+2/3", sp:"1/2", g:"Quark · 2nd generation", note:"The J/ψ meson is made of a c quark and its antiquark (c <span class='bar'>c</span>)."},
  {s:"t", n:"top", c:"q", m:"≈ 172.6 GeV/c²", q:"+2/3", sp:"1/2", g:"Quark · 3rd generation", note:"The heaviest known elementary particle; it decays before it has the chance to form a hadron."},
  {s:"g", n:"gluon", c:"b", m:"0", q:"0", sp:"1", g:"Gauge boson", note:"Carries the strong interaction; it also carries colour charge itself."},
  {s:"H", n:"Higgs boson", c:"h", m:"125.1 GeV/c²", q:"0", sp:"0", g:"Scalar boson", note:"Discovered in 2012 by ATLAS and CMS. In the Masterclass: H → ZZ* → 4 leptons. The asterisk means that at least one Z is 'virtual' (off shell): the mass of its lepton pair is well below 91 GeV."},
  {s:"d", n:"down", c:"q", m:"≈ 4.7 MeV/c²", q:"−1/3", sp:"1/2", g:"Quark · 1st generation", note:"Found once in the proton and twice in the neutron."},
  {s:"s", n:"strange", c:"q", m:"≈ 93 MeV/c²", q:"−1/3", sp:"1/2", g:"Quark · 2nd generation", note:"Found inside strange particles such as the kaon."},
  {s:"b", n:"bottom", c:"q", m:"≈ 4.18 GeV/c²", q:"−1/3", sp:"1/2", g:"Quark · 3rd generation", note:"The Υ meson is made of a b quark and its antiquark (b <span class='bar'>b</span>)."},
  {s:"γ", n:"photon", c:"b", m:"0", q:"0", sp:"1", g:"Gauge boson", note:"Carries the electromagnetic interaction. In CMS (if unconverted): no track, energy in the ECAL."},
  null,
  {s:"e", n:"electron", c:"l", m:"0.511 MeV/c²", q:"−1", sp:"1/2", g:"Lepton · 1st generation", note:"Forms the electron cloud of atoms. In CMS: track + energy in the ECAL."},
  {s:"μ", n:"muon", c:"l", m:"105.7 MeV/c²", q:"−1", sp:"1/2", g:"Lepton · 2nd generation", note:"A cousin of the electron that is ≈ 207 times heavier. In CMS it usually passes through all the layers and reaches the muon chambers."},
  {s:"τ", n:"tau", c:"l", m:"≈ 1.777 GeV/c²", q:"−1", sp:"1/2", g:"Lepton · 3rd generation", note:"The heaviest lepton; it decays before reaching the tracker."},
  {s:"Z", n:"Z boson", c:"b", m:"91.19 GeV/c²", q:"0", sp:"1", g:"Gauge boson", note:"Carries the weak interaction. In the Masterclass: Z → ee and Z → μμ."},
  null,
  {s:"ν<sub>e</sub>", n:"electron neutrino", c:"l", m:"No single mass for this flavour", q:"0", sp:"1/2", g:"Lepton · 1st generation", note:"No electric or colour charge; in CMS its possible presence is inferred from missing transverse momentum. Each neutrino flavour is a mixture of mass states. Experiments have measured differences between their squared masses and are still determining the absolute mass scale."},
  {s:"ν<sub>μ</sub>", n:"muon neutrino", c:"l", m:"No single mass for this flavour", q:"0", sp:"1/2", g:"Lepton · 2nd generation", note:"No electric or colour charge. Each neutrino flavour is a mixture of mass states. Experiments have measured differences between their squared masses and are still determining the absolute mass scale."},
  {s:"ν<sub>τ</sub>", n:"tau neutrino", c:"l", m:"No single mass for this flavour", q:"0", sp:"1/2", g:"Lepton · 3rd generation", note:"No electric or colour charge. Each neutrino flavour is a mixture of mass states. Experiments have measured differences between their squared masses and are still determining the absolute mass scale."},
  {s:"W", n:"W boson", c:"b", m:"80.37 GeV/c²", q:"±1", sp:"1", g:"Gauge boson", note:"Carries the weak interaction; it is electrically charged. In the Masterclass: W → eν and W → μν."},
  null
];

// Each question: q = question, o = [[option, why], ...], a = index of the correct option (from 0)
var QUIZ = {
m0: [
 {q:"How many students work at one computer during the data analysis?", a:1, o:[
  ["One student","The analysis is done in pairs; working alone is not recommended."],
  ["Two students","Correct: two students work together at one computer."],
  ["Four students","The group is not that large; each pair works with its own file."],
  ["The whole class at one computer","Each pair has its own computer and data file."]]},
 {q:"What is iSpy-webgl for?", a:0, o:[
  ["It shows events inside the detector in three dimensions","Correct: iSpy is an event display."],
  ["It combines the results of all groups","That is the job of CIMA."],
  ["It sets up the videoconference link with CERN","The videoconference is held over a separate link."],
  ["It controls the LHC beams","The Masterclass tools have nothing to do with the accelerator; they only display recorded data."]]},
 {q:"How many events are in the data file that one pair examines?", a:2, o:[
  ["10","That would be too few; the file is larger."],
  ["1000","That many events cannot be examined in 60–90 minutes."],
  ["100","Correct: each pair is given a file of 100 events."],
  ["One million","That many events can only be processed with computer programs."]]},
 {q:"What does the phrase “every event is a candidate” mean?", a:3, o:[
  ["Most events are fake","The events are real collisions; the word candidate describes the degree of certainty."],
  ["Only the events of candidates are counted","The phrase has nothing to do with selection."],
  ["Every event is definitely a W, Z or Higgs","Quite the opposite: no firm decision can be made from a single event."],
  ["A single event does not prove a particle; a pattern appears when many events are combined","Correct: we say “this could be a W”; the proof comes from statistics."]]},
 {q:"What happens in the videoconference at the end of the day?", a:1, o:[
  ["New data files are downloaded","The analysis ends before the videoconference."],
  ["The results are discussed with the moderators at CERN and with other schools","Correct: the combined results are shared and questions are asked."],
  ["A test is given","The videoconference is a discussion, not a test."],
  ["The detector is operated live","The Masterclass uses data recorded earlier."]]}
],
m1: [
 {q:"Which is the order from largest to smallest?", a:2, o:[
  ["atom → molecule → nucleus → quark → nucleon","A molecule is made of atoms and a quark is inside a nucleon; the order is mixed up."],
  ["nucleus → atom → nucleon → molecule → quark","The nucleus is inside the atom; the order is mixed up."],
  ["molecule → atom → nucleus → nucleon → quark","Correct: for a molecular substance, each level contains the next one."],
  ["quark → nucleon → nucleus → atom → molecule","That is the order from smallest to largest."]]},
 {q:"Roughly how big is an atom?", a:0, o:[
  ["≈ 10⁻¹⁰ m","Correct: the size of an atom's electron cloud is of this order."],
  ["≈ 10⁻¹⁵ m","That is the size of a proton or a neutron."],
  ["≈ 10⁻⁶ m","That is of the order of the size of a bacterium; much larger than an atom."],
  ["≈ 10⁻¹⁸ m","That is the measured upper limit for the size of a quark and an electron."]]},
 {q:"Why is higher energy needed to see smaller structures?", a:3, o:[
  ["Because smaller structures are hotter","Temperature plays no role here."],
  ["Because detectors are cheaper at high energy","It is a requirement of physics, not of cost."],
  ["Because small particles are heavier","There is no such simple relation between size and mass."],
  ["Because the wavelength λ = h/p gets shorter as the momentum increases","Correct: a short wavelength can resolve a small detail."]]},
 {q:"What are the proton and the neutron called together?", a:1, o:[
  ["Lepton","Leptons are the electron, muon, tau and the neutrinos."],
  ["Nucleon","Correct: the particles that make up the nucleus are called nucleons."],
  ["Boson","The proton and the neutron are fermions with spin 1/2."],
  ["Quark","The proton and the neutron are made of quarks; they are not quarks themselves."]]}
],
m2: [
 {q:"How many quark and lepton flavours are there, counting each flavour once?", a:2, o:[
  ["6","There are only 6 quarks or only 6 leptons; the total is more than that."],
  ["4","That is the number of forces."],
  ["12","Correct: 6 quarks and 6 leptons."],
  ["17","That is close to the number of kinds of elementary particles including the Higgs and the gauge bosons; it is not the number of fermions."]]},
 {q:"Which particles carry the weak interaction?", a:0, o:[
  ["W⁺, W⁻ and Z","Correct: these are the gauge bosons of the weak interaction."],
  ["Photon","The photon carries the electromagnetic interaction."],
  ["Gluon","The gluon carries the strong interaction."],
  ["Higgs boson","The Higgs is related to the mass mechanism; it is not a carrier of the weak interaction."]]},
 {q:"Which fundamental force is not part of the Standard Model?", a:3, o:[
  ["Strong","The strong interaction is part of the SM (gluons)."],
  ["Electromagnetic","The electromagnetic interaction is part of the SM (photon)."],
  ["Weak","The weak interaction is part of the SM (W, Z)."],
  ["Gravity","Correct: gravity is described by general relativity; it has not yet been included in the SM."]]},
 {q:"What is the spin of the Higgs boson?", a:1, o:[
  ["1/2","The elementary quarks and leptons have spin 1/2."],
  ["0","Correct: the Higgs is the only known elementary particle with spin 0."],
  ["1","The Standard Model gauge bosons have spin 1."],
  ["2","A particle with spin 2 (the graviton) is hypothetical and has not been observed."]]},
 {q:"Which of the following is one of the questions the Standard Model cannot answer?", a:2, o:[
  ["Why is the electron negatively charged?","The signs of charges are a naming convention; it is not an open question of the SM."],
  ["Why is the proton made of uud?","The quark content of the proton is explained by the strong-interaction part of the SM."],
  ["Why is there more matter than antimatter in the universe?","Correct: this difference cannot be explained by the SM."],
  ["Why is the photon massless?","The SM explains this: the photon does not acquire mass in the Higgs mechanism."]]}
],
m3: [
 {q:"How many GeV is 1 TeV?", a:3, o:[
  ["10","The prefixes grow by factors of 1000, not 10."],
  ["100","The prefixes grow by factors of 1000."],
  ["1,000,000","That is the value of 1 TeV in MeV."],
  ["1000","Correct: T = 10¹², G = 10⁹."]]},
 {q:"Why can the mass of the Z boson be written as “91.19 GeV”, in an energy unit?", a:0, o:[
  ["With E = mc², mass and energy correspond to each other","Correct: mass is written in GeV/c², or in GeV when c = 1."],
  ["The Z boson has no mass","The Z is heavy: ≈ 97 times heavier than the proton."],
  ["A particle's mass and total energy always have the same numerical value","In units with c = 1, the total energy equals the mass only in the particle's rest frame."],
  ["Mass cannot be measured at the LHC","It is measured with the invariant mass calculation (Module 8)."]]},
 {q:"What are the valence quarks of the proton?", a:1, o:[
  ["udd","That is the quark content of the neutron."],
  ["uud","Correct: two u and one d; charge +2/3 + 2/3 − 1/3 = +1."],
  ["uuu","That would give charge +2; the proton has charge +1."],
  ["u<span class='bar'>d</span>","A quark and an antiquark form a meson; the proton is a baryon."]]},
 {q:"Why is not all of the 13.6 TeV available for producing new particles in a particular hard scattering?", a:2, o:[
  ["Because energy is not conserved","Energy is always conserved."],
  ["Because the detector absorbs half of the energy","The detector measures the products after the collision; it does not affect the production."],
  ["Because the colliding quarks and gluons carry only a fraction of the proton's energy","Correct: the hard scattering takes place between constituents of the protons."],
  ["Because the protons slow down before the collision","The beams arrive at the collision point with full energy."]]}
],
m4: [
 {q:"Through which interaction does a neutrino interact with matter?", a:3, o:[
  ["Electromagnetic","The neutrino has no electric charge."],
  ["Strong","The neutrino is a lepton, so it does not take part in the strong interaction."],
  ["Ionisation","Ionisation is a detector process. A neutrino does not leave an ordinary charged-particle track."],
  ["Weak","Correct: this is why it almost always passes through the detector without leaving a trace."]]},
 {q:"By which process does a high-energy photon interact most in matter?", a:1, o:[
  ["Photoelectric effect","The photoelectric effect dominates at low energies."],
  ["Electron–positron pair production","Correct: this is the dominant process at high energy and it starts a shower."],
  ["By leaving an ionisation track","The photon is neutral; it leaves no track in the tracker."],
  ["Nuclear interaction","This process is important for hadrons."]]},
 {q:"What does a calorimeter measure?", a:0, o:[
  ["The energy of a particle, by stopping it","Correct: the calibrated shower signal is proportional to the incoming energy."],
  ["The charge, from the curvature of the track","That is the job of the tracker."],
  ["The lifetime of a particle","A calorimeter does not measure lifetimes."],
  ["Only the energy of neutrinos","Neutrinos do not stop in the calorimeter either."]]},
 {q:"What does a photomultiplier tube (PMT) do?", a:2, o:[
  ["It produces a magnetic field","That is the job of the solenoid."],
  ["It accelerates the proton beams before they collide","The LHC accelerates the beams. A photomultiplier accelerates and multiplies electrons inside the tube to amplify a light signal."],
  ["It turns faint light into electrons and multiplies these electrons step by step","Correct: a measurable current is obtained with the photocathode and the dynodes."],
  ["It counts gas ions","That is the job of a gas detector."]]},
 {q:"For which detector did Georges Charpak receive the 1992 Nobel Prize in Physics?", a:1, o:[
  ["The bubble chamber","The bubble chamber is an older detector and is not Charpak's."],
  ["The multiwire proportional chamber","Correct: with many anode wires it allows fast track measurement over a large area."],
  ["The silicon pixel detector","Charpak's prize was for gas detectors."],
  ["The lead tungstate calorimeter","That is the material of the CMS ECAL; it is unrelated to the prize."]]}
],
m5: [
 {q:"Which layer tells an electron from a photon?", a:0, o:[
  ["The tracker","Correct: an electron usually has a track matched to its ECAL deposit; an unconverted photon has none. Both stop in the ECAL."],
  ["The HCAL","Neither of them gets as far as the HCAL."],
  ["The muon chambers","Neither of them reaches the muon chambers."],
  ["The solenoid","The solenoid does not measure; it produces the field."]]},
 {q:"Why are the muon chambers on the outside?", a:3, o:[
  ["Because muons are very light","The muon is ≈ 207 times heavier than the electron."],
  ["Because the muon chambers are the most expensive layer","Physics, not cost, decides the placement."],
  ["Because muons are produced only there","Many muons in this exercise come from decays near the collision point."],
  ["Because muons usually lose relatively little energy in the calorimeters and reach the outer chambers","Correct: most hadrons deposit their energy earlier, although some penetrate farther."]]},
 {q:"What is the CMS ECAL made of?", a:2, o:[
  ["Brass and plastic scintillator","That is the material of the barrel and endcap HCAL."],
  ["Silicon","That is the material of the tracker."],
  ["Lead tungstate (PbWO₄) crystals","Correct: ≈ 76,000 crystals."],
  ["Iron","Iron is in the return yoke that carries the muon chambers."]]},
 {q:"What does a long red track reaching the muon chambers in iSpy show?", a:1, o:[
  ["An electron","An electron track is green and ends in the ECAL."],
  ["A muon","Correct: a long red track is a muon."],
  ["Missing energy","Missing energy is shown by a purple/magenta arrow."],
  ["A photon","A photon has no track."]]},
 {q:"What is the signature of a neutral hadron (e.g. a neutron)?", a:0, o:[
  ["No track; most of its energy in the HCAL","Correct: because it is neutral it leaves no track, and because it is a hadron it stops in the HCAL."],
  ["A track; energy in the ECAL","That is the signature of an electron."],
  ["No track; energy in the ECAL","That is the signature of a photon."],
  ["No signal at all","That is the case for a neutrino."]]}
],
m6: [
 {q:"What is transverse momentum (p<sub>T</sub>)?", a:2, o:[
  ["The component of the momentum along the beam axis","That is the longitudinal component."],
  ["The total energy of the particle","Energy and momentum are different quantities."],
  ["The component of the momentum perpendicular to the beam axis","Correct: for a given field and charge, the radius in the transverse view gives this component."],
  ["The radius of the track","The radius is calculated from p<sub>T</sub>, but it is not p<sub>T</sub> itself."]]},
 {q:"At B = 3.8 T, roughly what is the radius of a track with one unit of charge and p<sub>T</sub> = 10 GeV?", a:1, o:[
  ["≈ 0.88 m","That is the radius of a 1 GeV track."],
  ["≈ 8.8 m","Correct: r = 10 / (0.3 · 3.8) ≈ 8.8 m."],
  ["≈ 88 m","That corresponds to a track of ≈ 100 GeV."],
  ["≈ 1.1 m","That is the outer radius of the tracker."]]},
 {q:"In the iSpy Y-X view, what charge does a track that curves clockwise have?", a:0, o:[
  ["Positive","Correct: by the QuarkNet convention a positive track curves clockwise."],
  ["Negative","A negative track curves anticlockwise."],
  ["Neutral","Neutral particles leave no track and do not curve."],
  ["Curvature does not tell the charge","The direction of curvature gives the sign of the charge."]]},
 {q:"Why does a muon track with transverse momentum 40 GeV/c look almost straight in the tracker?", a:3, o:[
  ["Because muons are not affected by a magnetic field","Muons are charged and are affected by the field."],
  ["Because there is no magnetic field in the tracker","The tracker is inside the 3.8 T solenoid."],
  ["Because high-energy tracks do not curve","They do curve, but only very slightly."],
  ["Because the radius is ≈ 35 m while the tracker is ≈ 1.1 m","Correct: the sagitta is only ≈ 4 mm."]]},
 {q:"In a W candidate, what do you do if you cannot tell which way the lepton curves?", a:2, o:[
  ["I choose W⁺, because it is more frequent","That artificially raises the W⁺:W⁻ ratio."],
  ["I delete the event","There is no need to delete the event; it is a W candidate even if the charge is unknown."],
  ["I choose W± (charge could not be determined)","Correct: this option is meant for exactly this case."],
  ["I choose Z","An event with a single lepton and MET is not a Z candidate."]]}
],
m7: [
 {q:"How is the missing transverse momentum vector defined?", a:1, o:[
  ["The total energy measured in the calorimeters","That is the visible energy, not the missing one."],
  ["The negative of the vector sum of the transverse momenta of all visible particles","Correct: the vector that is left over for the balance; its magnitude is the MET."],
  ["The directly measured energy of the neutrino","CMS does not detect the neutrino; its possible presence is inferred from the momentum imbalance."],
  ["The energy loss of the beams","MET is the momentum imbalance in a single event."]]},
 {q:"Why is the momentum balance set up only in the transverse plane?", a:3, o:[
  ["Because there is no magnetic field in the transverse plane","The field has nothing to do with the balance calculation."],
  ["Because the detector cannot measure longitudinal momentum","The longitudinal momentum of tracks is also measured; the problem is the initial value."],
  ["Because longitudinal momentum is not conserved","Momentum is conserved in every direction."],
  ["Because the initial longitudinal momentum of the colliding quarks and gluons is unknown","Correct: at the start we only know that the transverse sum is ≈ 0."]]},
 {q:"An event has a single long red track and 35 GeV of MET. What is it a candidate for?", a:0, o:[
  ["W → μν","Correct: one muon and large MET."],
  ["Z → μμ","A Z needs two muons."],
  ["W → eν","An electron track is green and ends in the ECAL."],
  ["H → γγ","Photons have no tracks."]]},
 {q:"Two oppositely charged electrons have an invariant mass of 91 GeV. The event has 5 GeV of MET. Which parent is a good candidate?", a:2, o:[
  ["W → eν","A W has a single visible lepton and usually large MET."],
  ["A neutrino pair","Neutrinos are invisible; here there are two visible leptons."],
  ["Z → ee","Correct: an opposite-charge ee pair with a mass near 91 GeV and small MET is a good Z candidate."],
  ["W → μν","There is no muon here."]]}
],
m8: [
 {q:"With which formula is the invariant mass of two particles calculated (c = 1)?", a:1, o:[
  ["M = E₁ + E₂","This is true only if the total momentum is zero."],
  ["M² = (E₁ + E₂)² − |p₁ + p₂|²","Correct: this is the general definition."],
  ["M = p<sub>T1</sub> + p<sub>T2</sub>","The sum of the transverse momenta is not the mass."],
  ["M² = E₁² + E₂²","The momentum terms are missing; this does not give a mass."]]},
 {q:"Why does the invariant mass come out the same in every frame of observation?", a:3, o:[
  ["Because energy is the same in every frame","Energy changes from frame to frame."],
  ["Because momentum is zero in every frame","Momentum is zero only in the rest frame of the parent particle."],
  ["Because the detector does not move","That is not the reason for invariance; it is a theoretical property."],
  ["Because the combination E² − |p|² is the same for all observers according to special relativity","Correct: just as the length of a rotated rod does not change."]]},
 {q:"For two muons M² ≈ 8343 GeV² was found. Roughly what is the mass, and what is it a candidate for?", a:0, o:[
  ["≈ 91 GeV, Z candidate","Correct: √8343 ≈ 91.3 GeV; the mass of the Z is 91.19 GeV."],
  ["≈ 125 GeV, Higgs candidate","√8343 ≈ 91; also, the Higgs decays into two muons only very rarely."],
  ["≈ 80 GeV, W candidate","A W cannot decay into two muons; charge would not be conserved."],
  ["≈ 3 GeV, J/ψ candidate","That would be √9; the square root of 8343 is much larger."]]},
 {q:"When is the approximate formula M² ≈ 2 p<sub>T1</sub> p<sub>T2</sub> [cosh(Δη) − cos(Δφ)] valid?", a:2, o:[
  ["When the leptons are slow","For slow leptons the mass cannot be neglected."],
  ["Only for electrons","It is valid for muons too, as long as E ≫ m."],
  ["When the mass of the leptons is small enough to neglect compared with their energy (E ≫ m)","Correct: this works well for the separated, energetic leptons of Z decays."],
  ["Exactly, in every case","It is approximate because the masses are neglected."]]},
 {q:"Why is no mass entered for W candidates in CIMA?", a:1, o:[
  ["Because the W has no mass","The mass of the W is 80.37 GeV."],
  ["Because the longitudinal momentum of the neutrino is unknown","Correct: the information needed for the invariant mass formula is missing."],
  ["Because the W decays only into quarks","In the Masterclass we use the lepton decays of the W."],
  ["Because the W moves fast","Invariant mass is not affected by motion."]]}
],
m9: [
 {q:"How does a Z boson look in iSpy in the Masterclass?", a:3, o:[
  ["One lepton and large MET","That is how a W candidate looks."],
  ["Only large MET","Without a visible lepton no classification can be made."],
  ["Four photons","This is not one of the Masterclass categories."],
  ["Two oppositely charged leptons, little or no MET","Correct: Z → ee or Z → μμ."]]},
 {q:"What is the J/ψ meson made of, and what is its mass?", a:0, o:[
  ["c <span class='bar'>c</span>, 3.097 GeV","Correct: the charm quark and its antiquark."],
  ["b <span class='bar'>b</span>, 9.460 GeV","That is the Υ(1S)."],
  ["u <span class='bar'>d</span>, 80.37 GeV","That is the quark pair from which a W⁺ is produced; not the J/ψ."],
  ["e⁺e⁻, 91.19 GeV","That is a product of a Z decay."]]},
 {q:"How does a resonance look in a mass histogram?", a:2, o:[
  ["The histogram is completely empty","An accumulation is expected, not an emptiness."],
  ["A smoothly falling curve","That is the typical look of background events."],
  ["A peak around the mass of the particle","Correct: the peak has a width (for the Z, a natural width of ≈ 2.50 GeV, broadened further by detector resolution)."],
  ["A single very thin line","Short-lived particles give a peak with a width greater than zero."]]},
 {q:"How does an H → γγ event with two unconverted photons look in iSpy?", a:1, o:[
  ["Two long red tracks","That would be two muons."],
  ["Two ECAL deposits with no track in the tracker","Correct: photons are neutral and stop in the ECAL."],
  ["Two green tracks and large MET","An unconverted photon has no track; MET is not expected either."],
  ["Four leptons","That is the H → ZZ* channel."]]},
 {q:"What is the reason that the W boson decays into the e and μ channels in roughly equal proportions?", a:3, o:[
  ["The masses of the electron and the muon are equal","The muon is ≈ 207 times heavier than the electron."],
  ["The detector detects both with the same efficiency","The detection efficiency may differ; it is not the reason for the ratio."],
  ["The W decays only into leptons","The W decays most often into pairs of quarks."],
  ["Lepton universality: the weak interaction couples to e and μ with the same strength","Correct: this is why we expect e:μ ≈ 1."]]}
],
m10: [
 {q:"An event has an e⁺e⁻ pair and a μ⁺μ⁻ pair. What is its category?", a:0, o:[
  ["2e2μ","Correct: an NP candidate that goes to the 4-lepton histogram."],
  ["ee","The muon pair must be counted as well."],
  ["μν","Here there are four leptons, not a single muon with MET."],
  ["zoo","This event fits the rules."]]},
 {q:"What do you do in an ambiguous event with one electron and one muon?", a:2, o:[
  ["I discard both","One lepton has to be kept."],
  ["I discard the lepton with the higher transverse momentum","The rule is the other way round."],
  ["I discard the lepton with the lower transverse momentum","Correct: the QuarkNet rule for ambiguities."],
  ["I make the event 2e2μ","2e2μ needs two electrons and two muons."]]},
 {q:"What do you do with an “electron” track that leaves no energy in the ECAL?", a:1, o:[
  ["Count it as a muon","A muon track reaches the muon chambers; its colour and length are also different."],
  ["Discard it","Correct: a real electron leaves energy in the ECAL."],
  ["Count it as two electrons","One track cannot be two particles."],
  ["Count it as a photon","A photon has no track; here there is a track."]]},
 {q:"Which view is chosen in iSpy in order to use the charge rule?", a:3, o:[
  ["Perspective, side view","The transverse curvature cannot be seen in a side view."],
  ["Any view","The rule depends on the direction of the view."],
  ["The Z-Y view","That is a view that contains the beam axis."],
  ["Orthographic, Y-X view","Correct: the transverse view; the rule is defined for this view."]]},
 {q:"In which of the following categories is a mass entered?", a:0, o:[
  ["μμ","Correct: two muons are a neutral-particle (NP) candidate."],
  ["μν","No mass is entered for W candidates."],
  ["eν","No mass is entered for W candidates."],
  ["zoo","No mass is entered for an event that cannot be classified."]]}
],
m11: [
 {q:"Why are the underlying W → eν and W → μν decay probabilities nearly equal?", a:1, o:[
  ["Because the electron and the muon have the same mass","Their masses are very different."],
  ["Because the W couples to the electron and the muon with the same strength (lepton universality)","Correct: this is why we expect e:μ ≈ 1."],
  ["Because the data files were prepared that way","The practice generator encodes this physics expectation; it is not its cause."],
  ["Because muons turn into electrons","A muon can decay to an electron and two neutrinos. That later decay does not explain the W branching fractions."]]},
 {q:"Why is the W⁺:W⁻ ratio greater than 1?", a:2, o:[
  ["Because positive particles are more stable","It has nothing to do with stability."],
  ["Because the detector sees positive charges better","The ratio comes from the physics of production."],
  ["Because the proton carries two u and one d valence quarks; W⁺ is formed from u <span class='bar'>d</span>","Correct: because the u quark is more abundant, W⁺ is formed more often."],
  ["Because W⁻ is never produced","W⁻ is also produced, just more rarely."]]},
 {q:"You count 100 events of one randomly occurring type (for example W<sup>+</sup> candidates). Roughly how large is the statistical uncertainty of this count?", a:0, o:[
  ["≈ 10 events (10%)","Correct: √100 = 10 events, that is 10%."],
  ["≈ 1 event (1%)","For 10,000 events, √N = 100 events, which is 1%."],
  ["≈ 50 events (50%)","That is far too large; the √N rule gives less."],
  ["There is no uncertainty","In random processes every count has an uncertainty."]]},
 {q:"In the 4-lepton histogram you saw two candidates near 125 GeV. Which is the correct interpretation?", a:3, o:[
  ["We have proved the Higgs boson","Two events are not enough for a discovery."],
  ["The Higgs boson does not exist","Few events do not prove its absence either."],
  ["These events are definitely wrong","The events are interesting candidates."],
  ["Interesting candidates, but there are not enough events in this data to draw a conclusion","Correct: this is the honest interpretation."]]},
 {q:"What does the “look-elsewhere” effect describe?", a:1, o:[
  ["A histogram should be examined in only one mass range","The effect describes the opposite: the consequence of looking in many places."],
  ["In a histogram with many bins it is normal to see a random bump somewhere","Correct: this is why meaning is not read into a single bump right away."],
  ["Looking at the data of other schools is forbidden","On the contrary, the data are combined."],
  ["Peaks always appear in the wrong place","Expected peaks appear in the expected places."]]}
],
teacher: [
 {q:"A student asks “Is this event a Z?”. What is the most suitable response?", a:2, o:[
  ["Saying “Yes, it is a Z.”","A ready-made answer prevents the student from applying the rule."],
  ["Telling the student to skip the event","The rule should be applied rather than skipping."],
  ["Asking “How many leptons do you see, what colour, is there MET?”","Correct: guiding with questions gets the student to apply the rule."],
  ["Collecting the cheat sheet","The cheat sheet is on the desk for exactly this job."]]},
 {q:"Your group has an assigned backup sheet. What should you do if CIMA is unavailable?", a:0, o:[
  ["Switch to the assigned backup sheet that was agreed beforehand","Correct: a backup agreed with the organiser in advance keeps the results recorded."],
  ["Cancel the analysis","There is no need for that when a backup route exists."],
  ["Share the results only by speaking","Recorded results are needed for the combined histograms."],
  ["Close iSpy and open it again","The problem is not in iSpy but in the tool that collects the results."]]},
 {q:"A group marks the W candidates whose charge it could not determine as W⁺. What is the result?", a:1, o:[
  ["It has no effect","The ratio is affected systematically."],
  ["The W⁺:W⁻ ratio is artificially enlarged","Correct: this is why the W± option should be used."],
  ["The e:μ ratio is distorted","The choice of charge does not change the type of lepton."],
  ["The mass histogram shifts","W candidates do not go into the mass histogram."]]},
 {q:"What is the reason for using the Y-X view in iSpy?", a:3, o:[
  ["It is more colourful","The colours do not depend on the view."],
  ["The mass calculation works only there","The mass calculation is done by selecting tracks."],
  ["MET appears only there","The main reason is the charge rule."],
  ["The charge rule (positive clockwise) is defined for this view","Correct: seen from another direction, the direction of curvature appears reversed."]]}
],
final: [
 {q:"What do we know about the size of the quark and the electron?", a:2, o:[
  ["≈ 10⁻¹⁵ m, like a proton","That is the size of the proton; quarks are inside the proton."],
  ["≈ 10⁻¹⁰ m, like an atom","That is the size of an atom."],
  ["No internal structure has been seen; their sizes are smaller than 10⁻¹⁸ m","Correct: this is a measured upper limit."],
  ["It has been proved to be exactly zero","An experiment can only give an upper limit."]]},
 {q:"Which interaction does the gluon carry?", a:0, o:[
  ["Strong","Correct: it holds quarks together in hadrons."],
  ["Weak","The weak interaction is carried by the W and Z."],
  ["Electromagnetic","The electromagnetic interaction is carried by the photon."],
  ["Gravity","Gravity is not in the SM."]]},
 {q:"Roughly what is the mass energy of the proton?", a:3, o:[
  ["0.511 MeV","That is the mass energy of the electron."],
  ["91.19 GeV","That is the mass of the Z boson."],
  ["6.8 TeV","That is the total energy of a proton at the LHC in Run 3."],
  ["≈ 0.938 GeV","Correct."]]},
 {q:"Why is Monte Carlo simulation used in experimental particle physics?", a:1, o:[
  ["To replace real data","The simulation is compared with the data; it does not replace them."],
  ["To know what to expect and what signals the detector will give","Correct: we cannot understand what we find without knowing what to expect."],
  ["To cool the detector","The simulation is a computational method."],
  ["To accelerate particles","Acceleration is the job of the LHC."]]},
 {q:"How strong is the magnetic field of the CMS solenoid?", a:2, o:[
  ["0.38 T","Ten times too small."],
  ["38 T","Ten times too large."],
  ["3.8 T","Correct."],
  ["1.1 T","1.1 m is the outer radius of the tracker; not the field."]]},
 {q:"With what radius does a track with one unit of charge and p<sub>T</sub> = 1 GeV curve in CMS?", a:0, o:[
  ["≈ 0.88 m","Correct: r = 1 / (0.3 · 3.8) ≈ 0.88 m."],
  ["≈ 8.8 m","That is the radius of a 10 GeV track."],
  ["≈ 3.8 m","The radius is proportional to 1/B, not to B."],
  ["It does not curve","A charged particle with nonzero p<sub>T</sub> always bends in the transverse plane of the 3.8 T field."]]},
 {q:"According to the QuarkNet cheat sheet, what is the MET usually like in Z events?", a:3, o:[
  ["Above 50 GeV","Large MET is more a feature of W events."],
  ["Exactly 20 GeV","20 GeV is a guide, not a fixed value."],
  ["Always zero","Measurement errors can create a small MET."],
  ["Smaller than 20 GeV or absent","Correct."]]},
 {q:"Two leptons back to back (Δφ = π) with the same η, each with p<sub>T</sub> = 45 GeV. What is the invariant mass? (M² ≈ 2 p<sub>T1</sub> p<sub>T2</sub> [cosh Δη − cos Δφ])", a:1, o:[
  ["45 GeV","The mass is not the p<sub>T</sub> of a single lepton."],
  ["90 GeV","Correct: M² = 2·45·45·(1 − (−1)) = 8100, M = 90 GeV."],
  ["0 GeV","That would be the case for two leptons going in the same direction."],
  ["180 GeV","Do not forget to take the square root: √8100 = 90."]]},
 {q:"Which statement about the Υ(1S) meson is true?", a:2, o:[
  ["c <span class='bar'>c</span>, 3.097 GeV","That is the J/ψ."],
  ["u <span class='bar'>d</span>, 80.37 GeV","That is related to W⁺ production."],
  ["b <span class='bar'>b</span>, 9.460 GeV","Correct."],
  ["A lepton pair, 91.19 GeV","That is a Z decay."]]},
 {q:"An event has three muons, including both charge signs. What is the rule?", a:0, o:[
  ["An oppositely charged pair is chosen","Correct: a neutral parent particle gives an oppositely charged pair."],
  ["All three are counted and 3μ is entered","There is no such category."],
  ["The event is made a zoo right away","The ambiguity rule is applied first."],
  ["The two muons with the lowest p<sub>T</sub> are chosen","The selection criterion is charge."]]},
 {q:"Roughly what is the QuarkNet reference value for W⁺:W⁻?", a:3, o:[
  ["1.0","That is the expected value for e:μ."],
  ["2.0","Because of sea quarks and momentum distributions it is not exactly 2."],
  ["0.7","W⁺ is formed more often; the ratio is greater than 1."],
  ["≈ 1.4","Correct."]]},
 {q:"You counted 42 W⁺ and 30 W⁻. Which is a correct interpretation?", a:1, o:[
  ["The ratio is 1.4; it has no uncertainty","Every count has an uncertainty of the order of √N."],
  ["The ratio is ≈ 1.4 ± 0.3; for a more precise result the data should be combined","Correct: √(1/42 + 1/30) ≈ 0.24 relative uncertainty."],
  ["The ratio should have been 2; the count is wrong","The expected value is ≈ 1.4."],
  ["Because the ratio is greater than 1, there is no W⁻","W⁻ was counted too (30 of them)."]]}
]
};
