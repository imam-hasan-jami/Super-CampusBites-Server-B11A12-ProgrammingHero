require("dotenv").config();
const express = require("express");
const cors = require("cors");
const { MongoClient, ServerApiVersion, ObjectId } = require("mongodb");

const app = express();
const port = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

const uri = `mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASSWORD}@cluster0.lqn2pwg.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0`;

const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  },
});

async function run() {
  try {
    const usersCollection = client.db("campuesbites").collection("users");
    const mealsCollection = client.db("campuesbites").collection("meals");
    const upcomingMealsCollection = client
      .db("campuesbites")
      .collection("upcomingMeals");
    const mealRequestsCollection = client
      .db("campuesbites")
      .collection("mealRequests");
    const mealReviewsCollection = client
      .db("campuesbites")
      .collection("mealReviews");
    const packagesCollection = client.db("campuesbites").collection("packages");

    // user related apis
    app.get("/users", async (req, res) => {
      const { search } = req.query;
      let query = {};

      if (search) {
        query = {
          $or: [
            { name: { $regex: search, $options: "i" } },
            { email: { $regex: search, $options: "i" } },
          ],
        };
      }

      const result = await usersCollection.find(query).toArray();
      res.send(result);
    });

    app.get("/users/:email", async (req, res) => {
      const email = req.params.email;
      const query = { email: email };
      const result = await usersCollection.findOne(query);
      res.send(result);
    });

    app.post("/users", async (req, res) => {
      const userProfile = req.body;
      const result = await usersCollection.insertOne(userProfile);
      res.send(result);
    });

    // package related apis
    app.get("/packages", async (req, res) => {
      const result = await packagesCollection.find().toArray();
      res.send(result);
    });

    app.get("/packages/:id", async (req, res) => {
      const id = req.params.id;
      const query = { _id: new ObjectId(id) };
      const result = await packagesCollection.findOne(query);
      res.send(result);
    });

    app.post("/packages", async (req, res) => {
      const packageData = req.body;
      const result = await packagesCollection.insertOne(packageData);
      res.send(result);
    });

    // meal related apis
    // app.get("/meals", async (req, res) => {
    //   const result = await mealsCollection.find().toArray();
    //   res.send(result);
    // });

    app.get("/meals", async (req, res) => {
      const { search, category, sort, order } = req.query;
      let query = {};
      let sortOptions = {};

      if (search) {
        query = { title: { $regex: search, $options: "i" } };
      }

      if (category && category !== "all") {
        query.category = category;
      }

      if (sort === "priceLow") {
        sortOptions = { price: 1 };
      } else if (sort === "priceHigh") {
        sortOptions = { price: -1 };
      } else if (sort === "likesLow") {
        sortOptions = { likes: 1 };
      } else if (sort === "likesHigh") {
        sortOptions = { likes: -1 };
      } else if (sort === "reviewsLow") {
        sortOptions = { reviewsCount: 1 };
      } else if (sort === "reviewsHigh") {
        sortOptions = { reviewsCount: -1 };
      } else if (sort === "likes") {
        sortOptions = { likes: order === "asc" ? 1 : -1 };
      } else if (sort === "reviewsCount") {
        sortOptions = { reviewsCount: order === "asc" ? 1 : -1 };
      } else if (sort === "price") {
        sortOptions = { price: order === "asc" ? 1 : -1 };
      } else {
        sortOptions = { _id: -1 };
      }

      const result = await mealsCollection
        .find(query)
        .sort(sortOptions)
        .toArray();
      res.send(result);
    });

    app.get("/meals/category/:category", async (req, res) => {
      const category = req.params.category;
      const query = { category: category };
      const result = await mealsCollection.find(query).toArray();
      res.send(result);
    });

    app.get("/meals/:id", async (req, res) => {
      const id = req.params.id;
      const query = { _id: new ObjectId(id) };
      const result = await mealsCollection.findOne(query);
      res.send(result);
    });

    app.post("/meals", async (req, res) => {
      const meal = req.body;
      const result = await mealsCollection.insertOne(meal);
      res.send(result);
    });

    app.put("/meals/:id/like", async (req, res) => {
      const mealId = req.params.id;
      const { userEmail } = req.body;

      if (!userEmail) {
        return res.status(400).send({ message: "User Email is required" });
      }

      try {
        const meal = await mealsCollection.findOne({
          _id: new ObjectId(mealId),
          likedBy: userEmail,
        });

        if (meal) {
          const result = await mealsCollection.updateOne(
            { _id: new ObjectId(mealId) },
            {
              $inc: { likes: -1 },
              $pull: { likedBy: userEmail },
            }
          );
          return res.send({ liked: false, result });
        } else {
          const result = await mealsCollection.updateOne(
            { _id: new ObjectId(mealId) },
            {
              $inc: { likes: 1 },
              $addToSet: { likedBy: userEmail },
            },
            { upsert: true }
          );
          return res.send({ liked: true, result });
        }
      } catch (error) {
        res.status(500).send({ message: error.message });
      }
    });

    // upcoming meals related apis
    app.get("/upcoming-meals", async (req, res) => {
      const result = await upcomingMealsCollection.find().toArray();
      res.send(result);
    });

    app.get("/upcoming-meals/:id", async (req, res) => {
      const id = req.params.id;
      const query = { _id: new ObjectId(id) };
      const result = await upcomingMealsCollection.findOne(query);
      res.send(result);
    });

    app.post("/upcoming-meals", async (req, res) => {
      const upcomingMeal = req.body;
      const result = await upcomingMealsCollection.insertOne(upcomingMeal);
      res.send(result);
    });

    app.put("/upcoming-meals/:id/like", async (req, res) => {
      const mealId = req.params.id;
      const { userEmail } = req.body;

      if (!userEmail) {
        return res.status(400).send({ message: "User Email is required" });
      }

      try {
        const meal = await upcomingMealsCollection.findOne({
          _id: new ObjectId(mealId),
          likedBy: userEmail,
        });

        if (meal) {
          const result = await upcomingMealsCollection.updateOne(
            { _id: new ObjectId(mealId) },
            {
              $inc: { likes: -1 },
              $pull: { likedBy: userEmail },
            }
          );
          return res.send({ liked: false, result });
        } else {
          const result = await upcomingMealsCollection.updateOne(
            { _id: new ObjectId(mealId) },
            {
              $inc: { likes: 1 },
              $addToSet: { likedBy: userEmail },
            },
            { upsert: true }
          );
          return res.send({ liked: true, result });
        }
      } catch (error) {
        res.status(500).send({ message: error.message });
      }
    });

    app.delete("/upcoming-meals/:id", async (req, res) => {
      const id = req.params.id;
      const query = { _id: new ObjectId(id) };
      const result = await upcomingMealsCollection.deleteOne(query);
      res.send(result);
    });

    // meal request related apis
    app.get("/meal-requests", async (req, res) => {
      const { search } = req.query;
      let query = {};

      if (search) {
        query = {
          $or: [
            { userName: { $regex: search, $options: "i" } },
            { userEmail: { $regex: search, $options: "i" } },
          ],
        };
      }

      const result = await mealRequestsCollection.find(query).toArray();
      res.send(result);
    });

    app.get("/meal-requests/:email", async (req, res) => {
      const email = req.params.email;
      const query = { userEmail: email };
      const result = await mealRequestsCollection.find(query).toArray();
      res.send(result);
    });

    app.post("/meal-requests", async (req, res) => {
      const mealRequest = req.body;
      const result = await mealRequestsCollection.insertOne(mealRequest);
      res.send(result);
    });

    // meal review related apis
    app.get("/reviews", async (req, res) => {
      const result = await mealReviewsCollection.find().toArray();
      res.send(result);
    });

    app.get("/reviews/:mealId", async (req, res) => {
      const mealId = req.params.mealId;
      const query = { mealId: mealId };
      const result = await mealReviewsCollection.find(query).toArray();
      res.send(result);
    });

    app.get("/reviews/user/:email", async (req, res) => {
      const email = req.params.email;
      const query = { userEmail: email };
      const result = await mealReviewsCollection.find(query).toArray();
      res.send(result);
    });

    app.post("/reviews", async (req, res) => {
      const review = req.body;
      const result = await mealReviewsCollection.insertOne(review);
      res.send(result);
    });

    // await client.db("admin").command({ ping: 1 });
    // console.log(
    //   "Pinged your deployment. You successfully connected to MongoDB!"
    // );
  } finally {
  }
}
run().catch(console.dir);

app.get("/", (req, res) => {
  res.send("Hello, CampusBites Server is running!");
});

app.listen(port, () => {
  console.log(`CampusBites Server is running on http://localhost:${port}`);
});