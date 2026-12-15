![](core/assets/35d945c9dc438056a986d1ce38b3183c/01.png)

# **Compile-Time Polymorphism**

Compile-time polymorphism is also known as static polymorphism or early binding. In this type of polymorphism, the compiler decides which function or operator to call during compilation. It is achieved using:

### **1. Function Overloading**

[**Function Overloading**](https://www.geeksforgeeks.org/cpp/function-overloading-c/) allows multiple functions to have the same name but different parameters. The difference can be in:

- Number of parameters
- Type of parameters

```c++
#include <bits/stdc++.h>
using namespace std;

class Geeks {
public:
    
    // Function to add two integers
    void add(int a, int b) {
        cout << "Integer Sum = " << a + b
        << endl;
    }
    
    // Function to add two floating point values
    void add(double a, double b) {
        cout << "Float Sum = " << a + b
        << endl ;
    }
};

int main() {
    Geeks gfg;
    
    // add() called with int values
    gfg.add(10, 2);

    // add() called with double value
    gfg.add(5.3, 6.2);

    return 0;
}
```

**Output**

> Integer Sum = 12
> Float Sum = 11.5

### **2. Operator Overloading**

[**Operator overloading**](https://www.geeksforgeeks.org/cpp/operator-overloading-cpp/) allows operators like +, -, and * to work with user-defined data types such as classes. It lets us define how an operator should behave when used with custom objects.

For example:

- The + operator adds two integers.
- The same + operator can concatenate two strings.
- We can also define how + should behave for custom classes.

This makes code more readable and natural.

**Note:** Most operators in C++ can be overloaded, but operators such as ::, ., .*, ?:, and sizeof cannot be overloaded because they are essential to the core functionality of the language.

```c++
#include <iostream>
using namespace std;

class Complex {
public:
    int real, imag;
    
    Complex(int r, int i) :
    real(r), imag(i) {}

    // Overloading the '+' operator
    Complex operator+(const Complex& obj) {
        return Complex(real + obj.real, imag + obj.imag);
    }
};

int main() {
    Complex c1(10, 5), c2(2, 4);
    
    // Adding c1 and c2 using + operator
    Complex c3 = c1 + c2;  
    cout << c3.real << " + i" << c3.imag;
    return 0;
}
```

**Output**

> 12 + i9

- The class Complex stores real and imaginary parts and defines an overloaded + operator to add two Complex objects.
- When c1 + c2 is used, the overloaded + function is automatically called and adds both real and imaginary values separately.
- The result is stored in c3, which represents the sum of the two complex numbers and is then printed.

# **2. Runtime Polymorphism**

Runtime polymorphism is also known as dynamic polymorphism or late binding. In this type, the function call is resolved during program execution instead of compilation. It is achieved using:

### **Real-Life Illustration of Polymorphism**

Different animals represent polymorphism, where the same method speak() produces different outputs such as Bark, Meow, and Moo depending on the object calling the method.

![](core/assets/35d945c9dc438056a986d1ce38b3183c/02.png)

In above Diagram:

- A Dog object says Bark
- A Cat object says Meow
- A Cow object says Moo

Even though all animals use the same function name speak(), the behavior changes according to the object.

### **1. Function Overriding**

[**Function Overriding**](https://www.geeksforgeeks.org/cpp/function-overriding-in-cpp/) occurs when a derived class defines one or more member functions of the base class. That base function is said to be overridden. The base class function must be declared as[ **virtual function**](https://www.geeksforgeeks.org/cpp/virtual-function-cpp/) for runtime polymorphism to happen.

```c++
#include <bits/stdc++.h>
using namespace std;

class Base {
public:

    // Virtual function
    virtual void display() {
        cout << "Base class function";
    }
};

class Derived : public Base {
public:

    // Overriding the base class function
    void display() override {
        cout << "Derived class function";
    }
};

int main() {
    
    // Creating a pointer of type Base
    Base* basePtr;
    
    // Creating an object of Derived class
    Derived derivedObj;

    // Pointing base class pointer to 
    // derived class object
    basePtr = &derivedObj;
    
    // Calling the display function 
    // using base class pointer
    basePtr->display();
    return 0;
}
```

**Output**

> Derived class function

- A virtual function display() is defined in the base class and is overridden in the derived class.
- A base class pointer is used to point to a derived class object.
- When display() is called using the base pointer, the derived class version is executed at runtime due to dynamic binding.

# **Runtime Vs Compiler Time Polymorphism**

The major [difference between the compile-time and runtime polymorphism](https://www.geeksforgeeks.org/cpp/compile-time-vs-run-time-polymorphism-difference-in-cpp/) is:

| **Compile Time Polymorphism** | **Run time Polymorphism** |
|---|---|
| Also called static binding | Also called dynamic binding |
| Achieved using function overloading and operator overloading | Achieved using virtual functions and function overriding |
| Decision made by the compiler at compile time | Decision made at runtime using vtables |
| Faster due to early binding | More flexible but slightly slower |

> Overload: **Same** function but **different** input parameters.
> Override: **Same** function and **same** input parameters.
> Both of them is POLYMORPHISM.

class olmasa just function overload olsa poly olur mu?

---

# Virtual Functions

```c++
class Animal {
public:
    void makeSound() {
        cout << "Animal Sound...\n";
    }
};

class Dog : public Animal {
public:
    void makeSound() {
        cout << "Hav hav!\n";
    }
};
```

```c++
Animal* h = new Dog(); // Taban sınıf işaretçisi, türetilmiş nesneyi gösteriyor
h->makeSound();           // Sence ekranda ne yazar?
```

**What will this code gives?**

**Answer:** “Animal Sound”

Why? Even you create a `Dog` object, because of that the type of this object is `Animal*`, C++ selects the base class. This is named as **Early Binding**.

If your goal is to make sure that no matter what the pointer type is (`Hayvan*`), the actual object's function (`Kopek` or `Kedi`) gets executed, you add the `virtual` keyword to the base class function.

```c++
class Animal {
public:
    virtual void makeSound() { // <-- SİHİRLİ KELİME
        cout << "Animal Sound...\n";
    }
};
```

When we define this function with `virtual` keyword, in this time we can achieve “Hav hav!”

# Abstract Class and Pure Virtual Functions

**Normal Virtual Function:**  

```c++
class Animal {

	public:
		virtual void makeSound() { };
};
```

**Pure Virtual Function:**

```c++
class Animal {

	public:
		virtual void makeSound() = 0;
};
```

If a class even have just one pure virtual function, this class will named **abstract class.** What is coming new with abstract class?

- Programmer cannot create any abstract class. 
- Function must override in base class.

# Virtual Destructor

Normal destructor definition:

```c++
class Base {

	public: 	
		~Base() { std::cout << "Base Destructed!" << std::endl; }
};

class Derived : public Base {
	
	private:
		int* data; // stores in heap
	
	public:
		Derived() {
			data = new int[100];
			std::cout << "Derived created and memory taken!" << std::endl;
		}
		~Derived() {
			delete[] data;
			std::cout << "Derived destructed and memory is cleaned!" << std::endl:;
		}
};

int main() {
	
	Base* ptr = new Derived();
	
	delete ptr;
	
	return 0;
}
```

**Output:**

```
Derived created and memory taken!
Base Destructed!
```

**Warning!** “Derived destructed and memory is cleaned!” is never printed on the screen. Why this like happened?

- Running just `delete[] ptr`  
- Pointer type of `ptr` is `Base*`  
- Destructor function is not virtual
- So C++ made early binding as we mentioned previous headings. So C++ choose just `Base` class destructor.
- Even C++ doesn’t hear of `Derived` class’s destructor function, directly delete to the `Base` class.

**Solution:**  **Virtual Destructor**

```c++
class Base {
	
	public:
		virtual ~Base() { std::cout << "Base Destructed but Virtual!" << std::endl; }
};
```

Now when we run `delete ptr`, what happened?

- CPU looked into a point of the object in `vptr`.
- That understand is that object is `Derived` object.
- Firstly runs destructor of `Derived` object.
- Later than, moved to the upper `Base` class and runs dectructor of `Base` object.

```
Derived created and memory taken!
Derived destructed and memory is cleaned!
Base Destructed but Virtual!
```

## When should we use this Virtual Destructor?

We cannot use in every inheritance to this virtual destructor because of:

- Size Overhead
- Design Purposes

**Perfect Design Rule for Virtual Destructor from Herb Sutter:**

> A class destructor should be public and virtual, or protected and non-virtual.

- If class will be base class and will use polymorphism: `public: virtual ~Base()`
- If class will inherited by someone’s but not deleted from `Base*` : `protected: ~Base()`  

# Virtual Base Classes

## The Diamond Problem

The Diamond Problem is an ambiguity issue that occurs in multiple inheritance when a derived class inherits from two classes, and both of those classes inherit from the same base class, forming a diamond-shaped inheritance graph.

![](core/assets/35d945c9dc438056a986d1ce38b3183c/03.png)

```c++
// normbase.cpp
// ambiguous reference to base class
class Parent {
	
	protected:
		int basedata;
};

class Child1 : public Parent { };
class Child2 : public Parent { };
class Grandchild : public Child1, public Child2 {

	public:
		int getdata() { return basedata; }   // ERROR: ambiguous
};
```

**The Issue:** "As a result, the final derived class gets **duplicate copies** of the base class's member variables, which causes ambiguity when the compiler tries to access them."

A Virtual Base Class is a mechanism used to prevent the duplication of base class members in multiple inheritance. By using the `virtual` keyword during inheritance (`virtual public`), we ensure that only a single, shared instance of the base class exists in the derived object.

```c++
// normbase.cpp
// ambiguous reference to base class
class Parent {
	
	protected:
		int basedata;
};

class Child1 : virtual public Parent { };
class Child2 : virtual public Parent { };
class Grandchild : public Child1, public Child2 {

	public:
		int getdata() { return basedata; }   // ERROR: ambiguous
};
```

To solve the Diamond Problem and avoid ambiguity caused by multiple copies of a base class, we use **virtual inheritance** to share a **single shared instance** of the base class data.

## What if?

What would I observe if I wrote `class Grandchild: virtual public Child1, virtual public Child2` instead?

- **No Compiler Errors:** The syntax is completely valid C++. The code will compile and execute without any issues.
- `BaseData`  **Remains a Single Instance:** Since `Child1` and `Child2` already virtually inherit from `BaseData` (`virtual public BaseData`), the top-level base class `BaseData` will still exist as a **single, shared instance** in memory. Adding `virtual` here does not alter or break that behavior.

**What Is the Real Architectural Purpose of Doing This?**

Doing this means **"future-proofing and continuing the virtual inheritance chain."**

Consider this scenario: You have defined `CalisanOgrenci`. What if another developer later derives a new class from it—for example, `InternStudentEmployee` (`StajyerCalisanOgrenci`)—which also inherits from another class branch?

- If you do **not** use `virtual` when inheriting from `Calisan` and `Ogrenci`, a new diamond problem could emerge for downstream classes.
- By writing `virtual public Calisan, virtual public Ogrenci`, you are telling the compiler:
> *"This class might also become part of another diamond pattern down the inheritance tree, so I am maintaining the virtual inheritance chain."*

---

- **For the current class (**`CalisanOgrenci`**):** It changes nothing regarding `Kisi`. `Kisi` is already shared and unique.
- **For future derived classes:** It guarantees that `Calisan` and `Ogrenci` themselves will also be shared as single instances if someone creates another multiple-inheritance structure further down the line.

# Friend Function

```c++
class beta;              // [1] needed for frifunc declaration

class alpha {

	private:
		int data;
	
	public:
		alpha() : data(3) {  }            //no-arg constructor
		friend int frifunc(alpha, beta);  //friend function
};

class beta {
	
	private:
		int data;
	
	public:
		beta() : data(7) {  }             //no-arg constructor
		friend int frifunc(alpha, beta);  //friend function
};

int frifunc(alpha a, beta b) {        //function definition

	return( a.data + b.data );
}

int main() {

	alpha aa;
	beta bb;
	cout << frifunc(aa, bb) << endl;     //call the function
	return 0;
}
```

**Friend Function:** function that is mentioned in two classes and tag with `friend` can access that two classes private members and can operate these.

**[1]** Because of the function parameters that are `(alpha, beta)` you must declare two of `alpha` and `beta` classes on the upper code lanes of the function declaration.
