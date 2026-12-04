# Last Wave game design

Last Wave introduces two strangers through a mystery they solve together. The first episode can be played independently. The second automatically pairs two live players after the blackout.

## Episode 01 · The day the ocean disappeared

1. The forest intro crosses the wooden bridge and lowers the camera into a Halloween-decorated dungeon. A turning sign presents the Supabase sign-in form. Players can skip the intro, and reduced-motion and audio preferences apply.
2. **Play story** starts the Tideline café opening, including Elizabeth Lee’s credited Voice of America footage and the reader-paced conversation with the player’s friend. Collect the bag and phone to start the movement, camera, and interaction lessons.
3. Leave the café, ask for beach directions, and reach the entrance with the friend. Follow the officer’s directions, get both passes, and enter together through the queue.
4. Explore the populated beach. Speak to the friend, collect the two included drinks, and observe the shoreline in any order. Three unpaused seconds after the last discovery, the wave warning starts.
5. Follow the evacuation route inland and reach the blackout. The ending offers save/load, replay, return to the calm beach, and **Continue to Episode 2**. The committed beach arrival and completed blackout each write an automatic checkpoint.

The café, city, and beach are continuous authored play spaces. The city includes open restaurant interiors and moving street traffic. The beach includes walkers, swimmers, horses, quad bikes, and passing boats.

## Episode 02 · A voice through the static

**Continue to Episode 2** starts an automatic public search. The room assigns patient 017 and 018 to opposite wings on physical Floor 5. The route descends through Floors 4, 3, and 2 to ground Floor 1.

On each floor:

1. Review the procedure tags and open the restricted patient file. The first wristband identifies the player’s role.
2. Both players use the corridor phones and pass the load charts. Each Casebook receives the register for its own patient.
3. In Maintenance, isolate the ward lights and balance the fuses by sorting the received ratings. Review Camera 04 to recover the partner’s transfer strip.
4. Return to the phones and pass both strips. Each player applies the authorization they received and uses their own stairs.

Players first see each other in the ground-floor surge room. The exit releases after both hold separate contacts simultaneously for six seconds. The room cancels an incomplete hold when either participant releases, pauses, or drops.

Voice requires explicit microphone consent. Text and evidence work while the microphone is off. Replacing a receiver or losing focus stops microphone capture. A temporary network drop can be recovered from the radio while the room’s two-minute reservation is valid.

## Controls and recovery

| Input | Action |
| --- | --- |
| WASD / arrows | Move relative to the camera |
| Hold Shift while moving | Run |
| Space | Jump |
| Mouse / wheel | Look and zoom |
| E | Interact with the visible prompt |
| J / M / P | Casebook, area map, or checkpoint menu |
| Escape | Close a dialog or release the mouse |
| Touch | Drag left to move, drag farther to run, drag right to look, double-tap right to jump |

Click the scene to capture the mouse for camera control. Closing the final gameplay dialog returns keyboard focus to the canvas. Text fields and open dialogs receive input while active. Captions, mute, and reduced-motion controls are available through the interface.

The Episode One checkpoint supports older save formats and safely projects mid-evacuation saves to before the warning. Episode Two uses a separate save format. Rejoining a live ward restores its in-memory state while the reservation exists. [Architecture](ARCHITECTURE.md)
