=== DONE

add layer feature like in photoshop/canva, so user can sort z-index also can eye for hide/show objects like edges, nodes, agents,etc. put the iconbutton below map 

=== DONE

make the control UI more amazing UX cohesive by separating context to icon tabs.. so now no need to far scrolls 

=== DONE

on first initialization load ex: ctrl + R or ctrl + shift R ... everyhting got lag and blank screen then components load laggingly very drop fps. any ideas?

=== DONE

should be no any types or unknown types at all in codebase

=== 

single tap/click at focused node on full card detail(react/pixi) LOD, should open ....

===

add amazing holographic legends

=== DONE

remove all labels from grouping and agents fleet in canvas

=== DONE

set the license as agpl so user need to contribute the code if not, should pay enterprise license

=== DONE

lets make the project as bun monorepo --filter in packages/ with @ schema and apps/web as the consumer . the vision is to let any graph db like neo4j, falkordb etc having amazing graph visual ... so consumer is only the example of how to use the everything in super simple e2e type safe config based. the name is axura-visual.

again the apps/web is sole example of how devs can use the sdk in the most super granular programmatic API and customizations.

---

we need @axura/schema as single shape of truth for everything to use

---

we need decompose to @axura/renderer-pixi

---

we need decompose to @axura/react

---

we need decompose to @axura/core The headless brain. Everything that doesn't touch PIXI directly. This package knows how to layout graphs, manage camera state, filter data, and emit events—but has zero DOM/Canvas dependencies.

=== DONE

propose best architectural design pattern for the project without compromising performance or any regression

=== DONE

each nodes and agents fleet should like having different height toward user camera to be perceived 3D parallax effect, but each nodes should not overlapping each other... so now on panning and zooming, feels so amazing. pay attention to affected things like edges, mini and detail cards etc

=== DONE

move grouping control from setting UI to dedicated like filter, put button above filter button menu, now we have three (setting , group, filter) 

=== 

while aim for DRY , each file should be 650 token at max. so please breakdown to another files that be reused by another... do it all without regression

=== DONE

implement biome and bun check script for bun tsc -b and bun run lint

=== DONE

all about agent fleet
1. entrance exist pixi anim so shaking weird, I want amazing distorted warp drive like in video game
2. many features in UI agent control of agent fleet not working. especially laser beaming, sizing, etc.. also the on off not working

=== DONE

add cinematic camera zoom in and out effect while focusing and defocusing node

=== DONE

search bar/field only expand on hover

=== DONE

while on focused node state, pixi blur effect for unfocused node. also the group circle

=== DONE

RTS Camera / RTS-style Camera should really follow cursor user intent direction... and there must be granular control on setting UI like how edge, on off, sensitivity, panning momentum etc, also has mode of always on vs holding ctrl+pan 

=== DONE

replace rectangle minimap with round like Ephemeris YrdVaab game , should also auto big on hover so no need expand button anymore... but for mobile view should stay rectangle

--- 

fix minimap

1. nodes color within minimap should be the same as nodes canvas color on cluster view
2. minimap touch/drag pan not working.

=== DONE

pixi: add depth perceived and cool smoky nebulas cloud effect so everything as good as Ephemeris YrdVaab game

=== DONE

lets add new type of node which is agent. implement it as AgentSystem, dont forget the laser beaming to nodes to represent human or ai working on task nodes and amazing UI UX.... but first create the Agent visuals as amazing fleet floating around like  Ephemeris YrdVaab game... then continue the interaction beaming lasers to nodes after my mark

.. use search-replace strategy, make sure in correct and valid format

=== DONE

currently on changing grouping data from default to type to etc... the group circle entrance is like from corner to centering... this not universe way, the correct way is like blackhole or starts appearing dissapearing. so make sure group circle and nodes within, has correct entrance and exit. we have gsap right?

=== DONE

add amazing search feature like google map, with amazing UI and cohesive UX with mobile first architecture that also aware other layouting

===

add dim focused toggle below tunnel vision, make sure its functioning well

=== DONE

grouping initialization has super slow movement for settled orbital position when coming together. user need to wait around 10 second to see all the nodes stable

=== DONE

ungrouped nodes should not really within group circle

=== DONE 

minimap data is not accurate about grouping and filtering feature

=== DONE

filtering feature: should not whole canvas data re-render on micro-interactions especially on de/focusing node, also configuring filters should stable no re initialization of canvas...

=== DONE

center/fit button in ZoomControls, double click/tap it should act as zoom to fit the focused node with its edges and relation nodes.. make sure not conflict with else double click behaviour

=== DONE

add card zoom feature (mini & full) (react & pixi) in control UI so that user can configure the size of the card 

=== DONE

Lets make the codebase DRY for less LOC without regression

---

Lets make the codebase DRY targetting state management for less LOC and state integrity. do it all without regression

=== DONE

1. replace all lerp based with GSAP
2. its hard to capture tap/click of fast moving nodes

=== DONE

vignette funnel should really centered at focused node, even on react or pixi card. currently the feature is not stable

===  DONE

overall UI and UX especially UI control and filter feature is so bad and ugly especially at desktop view, but its almost fine on mobile view. I want something modern estetic, awesome while super cohesive. way more better than neo4j... don't forget mobile first architecture...
oh also every UI parts like not aware of each other position and layering like minimap, zoom control , devtool etc... so sometimes they overlay overlapping each...

=== DONE

add feature like clickable/tapable edge arrow guide to go to related node as new focused node, this feature only show on focused node. so user no need to manually panning just to see the related node 

---

1. click/tap the arrow not working to change the focused node, 
2. make sure the camera auto center for next focused node
3. I want the arrow not too near the node, also reduce the size

=== DONE

centerIconButton in zoom control UI should act as camera center on focused node active, or camera data center on canvas on focused node inactive  

=== DONE

1. hide zoom control UI on mobile view
2. fix minimap feature on mobile view because often not working at initial, map show but content is blank
3. when vignette funnel is active, hovering on another node should not highlight it and its edges. just ignore
4. ring circle should behind the mini card and full detail card (pixi card)

=== DONE

add feature to UI control wether the mini card and full detail card be as react or as pixi.js... even as pixi.js the UI look should be very identical. this way, the consumer can have control to switch for full pixi.js performance...

=== DONE

modifying physic control should not redraw everything, especially orbit speed

=== DONE

1. add pixi tunnel vision effect while focused node state, make sure card react components overlayed. this will be useful for ADHD user, but can be controlled in control UI
2. make the card both react and pixi, both full and mini: not transparent

=== DONE

current layout not so mobile friendly.. so make everything mobile first architecture, every feature should be available to mobile view...  

=== DONE

there must be advanced dev tools that hide and showable... like showing fps etc. 

=== DONE

create amazing filtering (data exploration) feature that way more better UX than neo4j bloom.
1. so has super granular data filtering like neo4j bloom.
2. also in future, LOD zooming should not only on node full detail, but also about relationship level depth. why not combine with this filter feature?
3. user loves high levels to details flow

=== DONE

react (mini card and full detail card) on pixi, should only render at viewport for performance. just like google map did.

=== DONE

the panning both on mobile and desktop: should aware of the user effort, so like having deceleration velocity

=== DONE

combine pixi with gsap so can produce something amazing right?

=== DONE

stabilize the vignette tunnel vision feature, because sometimes its not working or maybe not aware of the state on every UI control change also on focus defocused node.

=== DONE

in badges detail level, replace node outer rectangle with round/circle that also data aware. this is useful want user wants to bind progress data type from ui control 

=== DONE

---
create amazing grouping feature

---
grouping feature

1. visualization should circle/round not abstract shapes
2. fix the positioning indefinitely, 
3. even on grouping , the nodes should maintain distance between
4. even on grouping, the ring circle, the node pixi vs react should not glitching, all in always sync position especially while focused node state
5. group control UI should not simple on off, should be super heavy data granularity and so much customization 

---

granural data control should also be about dynamic field/variable selections, but I also want gravity, repulsion, stiffness, friction, Node Spacing (Collision Radius), Group Compactness (Radial Force), and Damping (Stability) etc

---

1. node on all LOD level especially mini card and full detail card should be having distance even not overlapping each. at all cost especially on grouping active. 
2. on grouping, the group circle size should follows the nodes distance within not the other way
3. on grouping, should be no ring circle driffting,, 

---

1. grouping: when gravity on, and when node focused, the edge and ring got driffted... I want everything in sync of pixi tick at all condition
2. so on node focused, the node become center while everything is relative, just like when viewing earth, every else become moving when earth still

3. group circle distance each should also configurable in physic engine ui control 
4. group circle should also in gravity motion so everything feel solar systemic
5. collision should has different value on every LOD level, for example : mini card & full card not got overlapped

---



=== DONE

cursor on viewport edge should auto pan the camera

---

the edge panning should be smooth and momentum force, should also work for corner panning where side up/down is moving parallel

=== DONE

can you improve the performance because when load the react, the pixi feel lag.

=== DONE

1. mobile view: touch,drag behaviour should identical to google map mobile: double tap to zoom in, pinch out to zoom out, drag to pan
2. desktop view: also fix behaviour like stickness focuse/unfocused node on panning
3. all view: de/focus should auto center the node, of all level of details

1. single tap should be nothing on empty area, except hitting the relationship line, hitting the node 2. double tab should one level zoom in, 3. triple tap one level zoom out

=== DONE

why dont we globalize the state management especially for pixi and react components can communicate . also to make sure everything non redundant dry

=== DONE

improve the layout for mobile first architecture

=== 

1. de/focus should auto center the node, of all level of details
2. node relationships always has label name right?

=== DONE

1. changing node focus to another item while in focused node sometimes not working well , especially on all LOD level details
2. while using focus unfocused note, sometims zoom in out position innacurate
3. change focus to another node in mini card and detail card not working.

=== DONE

make sure no UI UX degrading while;
cards items is so ugly. should be real production ready quality. also text still blur


1. Zooming should also work for touch pinch and should smooth like google Earth 
2. Items on all levels should not overlapping, even should be no blurred pixi render on all levels, like card  
3. Should be there minimap 
4. Details reveal de reveal should has transition 
5. On focused node web should darken the other unrelated
6. cards items is so ugly. should be real production ready quality. also text still blur

=== DONE

make sure no UI UX degrading while;  1. setup the proper project structure 2. no cdn 3. use vite + swc + react + tailwind + zustand + pixi.js 4.  main project purpose is as highly customizable npm lib for another project
