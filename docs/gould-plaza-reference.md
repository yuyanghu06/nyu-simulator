# Gould Plaza references

The November 30, 2026 update uses four daytime photos supplied by the user.
The photos remain in the conversation. The game draws the plaza, furniture,
lettering and materials in Three.js.

| View | Details used |
| --- | --- |
| West Fourth Street | A long slatted timber canopy, black mesh panels, white university lettering and metal railings. The user's follow-up clarified that the tall face beside the ramp is also black mesh. |
| Toward Warren Weaver Hall | Pale and warm gray paving, small trees and low dark beds, slender black poles and loose outdoor furniture. |
| From under the canopy toward Kaufman | The canopy rhythm, dark and red chairs, staggered white seats and the view across the court. |
| Facing Tisch Hall | Nine low ivory seats with rounded triangular tops, a broad glass entrance with a pale stone frame, the school name and four pale aqua panel bays. |

The existing map sets the position and height of the buildings and courtyard.
Seat positions, paving seams and planting details are modeled from the photo
angles. The user confirmed that the seats glow after dark. Their color and
brightness are estimated from the description. The game uses a soft white
glow and the same New York sunset and sunrise as the rest of campus.
The street ramp and steps follow the taller rise in the existing game map.
The black mesh follows the ramp's slope, with the plaza slab set back behind it.

## Local checks

Chrome showed the plaza in daylight, at night, and after the following
sunrise. The nine seats and the soft light on the ground turned on and off
together. The street, Tisch, Warren Weaver and Kaufman views were all checked
against the supplied angles after the old window trim at Tisch was covered.

Independent walking checks reached the court by the ramp and the east
stairs, crossed under the canopy, and reached both Tisch door banks, the
Kaufman rotunda and the Warren Weaver entrance. Both Stern and Courant map
destinations worked. All nine seats stop a walking player at their footprint.
The timed campus route still reached Courant. The production build and all
65 repository tests passed. Independent review accepted the final build.

After the user corrected the wall material, Chrome captures from the same
sidewalk position showed the black mesh, open holes and recessed slab. All
seven walks and 65 tests passed again. Independent review accepted the change.

- [NYU Stern’s November 20 photo of the new plaza](https://www.stern.nyu.edu/experience-stern/news/press-releases/nyu-stern-reimagines-andre-koo-tech-mba-program-approaches-10th-anniversary)
- [NYU Stern’s entrance and location guide](https://www.stern.nyu.edu/experience-stern/contact-us/visit-stern)
- [NYU’s video with the plaza architect on the canopy and native planting](https://www.linkedin.com/posts/new-york-university_we-chatted-with-the-design-architect-who-activity-7376979215704825856-x4nB)
