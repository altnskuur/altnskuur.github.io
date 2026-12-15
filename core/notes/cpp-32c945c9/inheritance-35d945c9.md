---

# `protected` type:

- Kalıtım (Inheritance / Miras alma) senaryoları için özel olarak tasarlanmıştır.
- `protected` alan, `private` ile `public` arasında bir köprüdür. Dış dünyaya karşı `private`'tır: `main()` fonksiyonu veya sınıfla bağı olmayan herhangi bir dış kod, `protected` bir üyeye (değişken veya fonksiyon) doğrudan erişemez.
- Çocuk sınıflara karşı `public`'tir: O sınıftan türetilen (miras alan) tüm alt sınıflar (derived classes), sanki kendi içlerindeymiş gibi `protected` üyelere doğrudan erişebilir.
- Eğer bir sınıf tasarlıyorsan ve *"Bu değişkeni dış dünya görmesin, değiştiremesin (Private olsun). Ama yarın bir gün ben bu sınıftan yeni bir sınıf türetirsem, o alt sınıf bu değişkene performanslı ve doğrudan bir şekilde erişebilsin"* diyorsan, o üyeyi `protected` yaparsın.

```c++
#include <iostream>
#include <cstdint>

// 1. BASE CLASS (Taban Sınıf)
class Sensor {
private:
    int gizliID; // Sadece ve sadece Sensor sınıfı içinden erişilebilir.

protected:
    uint16_t rawData; // Dışarıya kapalı, ama alt sınıflar (I2CSensor) doğrudan erişebilir!

public:
    Sensor() : gizliID(101), rawData(0) {}
    
    void powerOn() {
        std::cout << "Sensor enerjilendirildi.\n";
    }
};

// 2. DERIVED CLASS (Türetilmiş / Alt Sınıf)
class I2CSensor : public Sensor {
private:
    uint8_t i2cAddress;

public:
    I2CSensor(uint8_t address) : i2cAddress(address) {}

    void readFromBus() {
        // I2C hattından veri okuma simülasyonu
        // 'rawData' değişkenine doğrudan erişebiliyoruz çünkü o PROTECTED!
        rawData = 0x3A7F; 
        
        // gizliID = 202; // DERLEME HATASI! gizliID private olduğu için alt sınıf bile erişemez.
        
        std::cout << "I2C cihazindan (0x" << std::hex << (int)i2cAddress 
                  << ") veri okundu. Ham Veri: 0x" << rawData << "\n";
    }
};

// 3. KULLANIM (Dış Dünya)
int main() {
    I2CSensor mySensor(0x4A);
    
    mySensor.powerOn();     // OK: Public fonksiyon çağrılabilir.
    mySensor.readFromBus(); // OK: Public fonksiyon çağrılabilir.

    // mySensor.rawData = 0; // DERLEME HATASI! main fonksiyonu dış dünya olduğu için protected alana dokunamaz.
    
    return 0;
}
```

# Derived Class and Base Class

![](core/assets/35d945c9dc438013a0d0eabd9fa430e8/01.png)

```c++
// counten.cpp
// inheritance with Counter class
#include <iostream>
using namespace std;

class Counter {                         //base class

	protected:                            //NOTE: not private
	unsigned int count;                   //count
	
	public:
	Counter() : count(0) { }              //no-arg constructor
	Counter(int c) : count(c) { }         //1-arg constructor
	
	unsigned int get_count() const { return count; }     //return count
	Counter operator ++ () { return Counter(++count); }  //incr count (prefix)
};

class CountDn : public Counter {        //derived class

	public:
	Counter operator -- () { return Counter(--count);    //decr count (prefix)
};

int main() {

	CountDn c1;                           //c1 of class CountDn
	cout << “\nc1=” << c1.get_count();    //display c1
	++c1; ++c1; ++c1;                     //increment c1, 3 times
	cout << “\nc1=” << c1.get_count();    //display it--c1; --c1;                           //decrement c1, twice
	cout << “\nc1=” << c1.get_count();    //display it
	cout << endl;
	return 0;
}
```

# Class Hierarchies

![](core/assets/35d945c9dc438013a0d0eabd9fa430e8/02.png)

```c++
// employ.cpp
// models employee database using inheritance
#include <iostream>

using namespace std;

const int LEN = 80;            //maximum length of names

class employee {               //employee class

	private:
		char name[LEN];              //employee name
		unsigned long number;        //employee number
	
	public:
		void getdata() {
	
			cout << “\n   Enter last name: “; cin >> name;
			cout << “   Enter number: “;      cin >> number;
		}

		void putdata() const {
		
			cout << “\n   Name: “ << name;
			cout << “\n   Number: “ << number;
		}
};

class manager : public employee {  //management class

	private:
		char title[LEN];             //”vice-president” etc.
		double dues;                 //golf club dues
	
	public:
		void getdata() {
			
			employee::getdata();
			cout << “   Enter title: “;          cin >> title;
			cout << “   Enter golf club dues: “; cin >> dues;
		}
		
		void putdata() const
		{
			employee::putdata();
			cout << “\n   Title: “ << title;
			cout << “\n   Golf club dues: “ << dues;
		}
};

class scientist : public employee {  //scientist class

	private:
		int pubs;                    //number of publications
	
	public:
		void getdata() {
			employee::getdata();
			cout << “   Enter number of pubs: “; cin >> pubs;
		}

		void putdata() const {
			employee::putdata();
			cout << “\n   Number of publications: “ << pubs;
		}
};

class laborer : public employee {    //laborer class

};

int main() {
	
	manager m1, m2;
	scientist s1;
	laborer l1;
	
	cout << endl;           //get data for several employees
	cout << “\nEnter data for manager 1”;
	
	m1.getdata();
	cout << “\nEnter data for manager 2”;
	
	m2.getdata();
	cout << “\nEnter data for scientist 1”;
	
	s1.getdata();
	cout << “\nEnter data for laborer 1”;

	l1.getdata();
	//display data for several employees
	cout << “\nData on manager 1”;

	m1.putdata();
	cout << “\nData on manager 2”;
	
	m2.putdata();
	cout << “\nData on scientist 1”;

	s1.putdata();
	cout << “\nData on laborer 1”;

	l1.putdata();
	cout << endl;
	
	return 0;
}

```

# Public and Private Inheritance

The keyword public specifies that objects of the derived class are able to access
public member functions of the base class. The alternative is the keyword private. When this
keyword is used, objects of the derived class cannot access public member functions of the
base class. Since objects can never access private or protected members of a class, **the result**
is that no member of the base class is accessible to objects of the derived class.

```c++
// pubpriv.cpp
// tests publicly- and privately-derived classes
#include <iostream>

using namespace std;

class A {               //base class

	private:
		int privdataA;      //(functions have the same access
	
	protected:            //rules as the data shown here)
		int protdataA;
	
	public:
		int pubdataA;
};

class B : public A {    //publicly-derived class

	public:
	void funct() {
	
		int a;
		a = privdataA;  //error: not accessible
		a = protdataA;  //OK
		a = pubdataA;   //OK
	}
};

class C : private A {   //privately-derived class

	public:
		void funct() {
		
			int a;
			a = privdataA;  //error: not accessible
			a = protdataA;  //OK
			a = pubdataA;   //OK
		}
};

int main() {

	int a;
	B objB;
	
	a = objB.privdataA;   //error: not accessible
	a = objB.protdataA;   //error: not accessible
	a = objB.pubdataA;    //OK (A public to B)
	
	C objC;
	a = objC.privdataA;   //error: not accessible
	a = objC.protdataA;   //error: not accessible
	a = objC.pubdataA;    //error: not accessible (A private to C)
	
	return 0;
}
```

# Levels of Inheritance

![](core/assets/35d945c9dc438013a0d0eabd9fa430e8/03.png)

```c++
// employ2.cpp
// multiple levels of inheritance
#include <iostream>

using namespace std;

const int LEN = 80;                //maximum length of names

class employee{

	private:
		char name[LEN];              //employee name
		unsigned long number;        //employee number
	
	public:
		void getdata() {
			
			cout << “\n   Enter last name: “; cin >> name;
			cout << “   Enter number: “;      cin >> number;
		}
		void putdata() const {
			
			cout << “\n   Name: “ << name;
			cout << “\n   Number: “ << number;
		}
};

class manager : public employee {  //manager class

	private:
		char title[LEN];             //”vice-president” etc.
		double dues;                 //golf club dues
	
	public:
		void getdata() {
			
			employee::getdata();
			cout << “   Enter title: “;          cin >> title;
			cout << “   Enter golf club dues: “; cin >> dues;
		}

		void putdata() const {
			
			employee::putdata();
			cout << “\n   Title: “ << title;
			cout << “\n   Golf club dues: “ << dues;
		}
};

class scientist : public employee {  //scientist class

	private:
		int pubs;                    //number of publications
	
	public:
		void getdata() {

			employee::getdata();
			cout << “   Enter number of pubs: “; cin >> pubs;
		}

		void putdata() const {
			
			employee::putdata();
			cout << “\n   Number of publications: “ << pubs;
		}
};

class laborer : public employee { }    //laborer class

class foreman : public laborer {       //foreman class

	private:
		float quotas;  //percent of quotas met successfully
	
	public:
		void getdata() {
			
			laborer::getdata();
			cout << “   Enter quotas: “; cin >> quotas;
		}

		void putdata() const {
		
			laborer::putdata();
			cout << “\n   Quotas: “ << quotas;
		}
};

int main() {

	laborer l1;
	foreman f1;
	
	cout << endl;
	cout << “\nEnter data for laborer 1”;
	
	l1.getdata();
	cout << “\nEnter data for foreman 1”;
	
	f1.getdata();
	cout << endl;
	cout << “\nData on laborer 1”;

	l1.putdata();
	cout << “\nData on foreman 1”;

	f1.putdata();
	cout << endl;
	
	return 0;
}
```

# Multiple Inheritance

![](core/assets/35d945c9dc438013a0d0eabd9fa430e8/04.png)

```c++
class A { };

class B { };

class C : public A, public B { };
```

# Aggregation

- **Inheritance:** Kind of relationship. Shows in UML diagram as an **arrow**.
```c++
class A { };

class B : public A { };
```

![](core/assets/35d945c9dc438013a0d0eabd9fa430e8/05.png)

- Aggregation Has-a / Part-whole relationship. Shows in UML diagram as an **empthy diamond**.
```c++
class student { };
class employee { };

class manager {

	student stu;    // stu is an object of class student
	employee emp;   // emp is an object of class employee
};

class scientist {

	student stu;    // stu is an object of class student
	employee emp;   // emp is an object of class employee
};

class laborer {
	
	employee emp;   // emp is an object of class employee
};

```

![](core/assets/35d945c9dc438013a0d0eabd9fa430e8/06.png)

# Composition

In aggregation, objects are typically passed from the outside into the container via pointers or references (representing a shared or weak relationship), whereas in composition, the object is usually created directly as a member inside the container or tightly bound to the whole through memory management (such as `std::unique_ptr`). Shows in UML diagram as an **filled diamond**.

![](core/assets/35d945c9dc438013a0d0eabd9fa430e8/07.png)
