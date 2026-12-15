#!/bin/bash
# Export every board to a web GLB (models/<name>.glb) and a still render (img/p[/wip]/<name>.webp).
# 3D model paths are first rewritten by resolve_models.py so the KiCad 10 flatpak finds every part.
SITE=/home/shinu/Documents/C/shrinathn.github.io
SRC=/home/shinu/Documents/C
M=$SITE/models; T=$SITE/.kitmp; mkdir -p $T
KC="flatpak run --command=kicad-cli org.kicad.KiCad"

g() { # name pcb [wip]
  local n=$1 pcb=$SRC/$2 out=$SITE/img/p; [ "$3" = wip ] && out=$SITE/img/p/wip
  python3 $SITE/scripts/resolve_models.py "$pcb" $T/$n.kicad_pcb | head -1
  $KC pcb export glb -f --subst-models --include-pads --include-tracks --include-silkscreen --include-soldermask \
      -o $T/$n.glb $T/$n.kicad_pcb >/dev/null 2>&1 &&
    python3 $SITE/scripts/glb_optimize.py $T/$n.glb $M/$n.glb | sed "s/.*: /   glb /"
  $KC pcb render --width 1400 --height 1050 --side top --background transparent --quality high --perspective \
      --rotate '-30,0,20' --zoom 0.65 -o $T/$n.png $T/$n.kicad_pcb >/dev/null 2>&1 &&
    magick $T/$n.png -trim +repage -resize '900x700>' -quality 85 $out/$n.webp
}
g booster booster/booster.kicad_pcb
g flasher flasher/flasher.kicad_pcb
g goodtorch goodtorch/goodtorch.kicad_pcb
g macropad_pico MacroPad/Hardware/pcb/macro_pad.kicad_pcb
g macropad_avr ../new_ideas/macro_pad/macro_pad/macro_pad.kicad_pcb wip
g motion_sensor ../new_ideas/motion_sensor/motion_sensor.kicad_pcb
g pettracker PetTracker/Thunder_tracker/Thunder_tracker.kicad_pcb
g ps1_wireless ps1_wireless/schematics/schematics.kicad_pcb
g security2_hub security_system2/security_system2_hardware/security_system2_hardware.kicad_pcb
g sensorboard SensorBoard/SensorBoard.kicad_pcb
g sippy Sippy/Sippy.kicad_pcb
g spotwelder SimpleSpotWelder/SimpleSpotWelder.kicad_pcb wip
g thermalsampler ThermalSampler/thermal_sampler.kicad_pcb
g thunderpad ThunderPad_Hardware/ThunderPad_Hardware.kicad_pcb
g wol_esp32 WakeOnLanESP32/WakeOnLanESP32.kicad_pcb

g lora_satellite LoRa_Satellite/LoRa_Satellite.kicad_pcb wip
g musicchanger MusicChanger/MusicChanger_Hardware/MusicChanger_Hardware.kicad_pcb wip
g security2_node security_system2/security_system2_nodes/security_system2_nodes.kicad_pcb wip
rm -rf $T
echo DONE; du -sh $M
