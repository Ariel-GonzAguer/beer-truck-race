/// <reference path="../pb_data/types.d.ts" />
// Shared race clock: races.startAt (epoch ms written by the host on creation)
// and race_states.finishTimeMs (ms since startAt when a racer finished).
migrate(
  (app) => {
    const races = app.findCollectionByNameOrId("races");
    races.fields.addAt(
      8,
      new Field({
        help: "",
        hidden: false,
        id: "number8799243950",
        max: null,
        min: 0,
        name: "startAt",
        onlyInt: true,
        presentable: false,
        required: false,
        system: false,
        type: "number",
      }),
    );
    app.save(races);

    const states = app.findCollectionByNameOrId("race_states");
    states.fields.addAt(
      14,
      new Field({
        help: "",
        hidden: false,
        id: "number3143355474",
        max: null,
        min: 0,
        name: "finishTimeMs",
        onlyInt: true,
        presentable: false,
        required: false,
        system: false,
        type: "number",
      }),
    );
    app.save(states);
  },
  (app) => {
    const races = app.findCollectionByNameOrId("races");
    races.fields.removeById("number8799243950");
    app.save(races);

    const states = app.findCollectionByNameOrId("race_states");
    states.fields.removeById("number3143355474");
    app.save(states);
  },
);
